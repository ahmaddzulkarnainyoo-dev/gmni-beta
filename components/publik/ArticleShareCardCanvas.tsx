"use client";

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from "react";

export type ArticleShareCardCanvasHandle = { toBlob: () => Promise<Blob | null> };
export type ArticleShareCardCanvasProps = {
  judul: string;
  ringkasan?: string | null;
  kategori: string;
  penulis: string;
  url: string;
  gambar?: string | null;
  format: "feed" | "story";
  tema: "kertas" | "merah" | "gelap";
  onReady?: (ready: boolean) => void;
};

const WARNA = {
  kertas: { latar: "#faf9f5", teks: "#141414", sekunder: "#4a4a4a", aksen: "#c62828" },
  merah: { latar: "#c62828", teks: "#ffffff", sekunder: "#fad6d5", aksen: "#ffffff" },
  gelap: { latar: "#141414", teks: "#ffffff", sekunder: "#c8c8c8", aksen: "#e53935" },
} as const;

function baris(ctx: CanvasRenderingContext2D, teks: string, lebar: number): string[] {
  const hasil: string[] = [];
  let sekarang = "";
  const tambahKataPanjang = (kata: string) => {
    let bagian = "";
    for (const karakter of Array.from(kata)) {
      const calon = `${bagian}${karakter}`;
      if (bagian && ctx.measureText(calon).width > lebar) {
        hasil.push(bagian);
        bagian = karakter;
      } else bagian = calon;
    }
    sekarang = bagian;
  };
  teks.trim().split(/\s+/).forEach((kata) => {
    const calon = sekarang ? `${sekarang} ${kata}` : kata;
    if (sekarang && ctx.measureText(calon).width > lebar) {
      hasil.push(sekarang);
      sekarang = "";
      if (ctx.measureText(kata).width > lebar) tambahKataPanjang(kata);
      else sekarang = kata;
    } else if (!sekarang && ctx.measureText(kata).width > lebar) {
      tambahKataPanjang(kata);
    } else sekarang = calon;
  });
  if (sekarang) hasil.push(sekarang);
  return hasil.length ? hasil : [""];
}

function teksDenganBatas(ctx: CanvasRenderingContext2D, teks: string, lebar: number): string {
  if (ctx.measureText(teks).width <= lebar) return teks;
  let hasil = "";
  for (const karakter of Array.from(teks)) {
    if (ctx.measureText(`${hasil}${karakter}…`).width > lebar) break;
    hasil += karakter;
  }
  return `${hasil.trimEnd()}…`;
}

function gambarLogo(ctx: CanvasRenderingContext2D, warna: string, x: number, y: number) {
  ctx.save();
  ctx.fillStyle = warna;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const sudut = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? 38 : 16;
    const px = x + Math.cos(sudut) * radius;
    const py = y + Math.sin(sudut) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function gambarKartu(canvas: HTMLCanvasElement, props: ArticleShareCardCanvasProps, cover?: HTMLImageElement | null) {
  const lebar = 1080;
  const tinggi = props.format === "story" ? 1920 : 1350;
  const skala = window.devicePixelRatio || 1;
  canvas.width = lebar * skala;
  canvas.height = tinggi * skala;
  canvas.style.aspectRatio = `${lebar} / ${tinggi}`;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(skala, skala);
  const warna = WARNA[props.tema];
  ctx.fillStyle = warna.latar;
  ctx.fillRect(0, 0, lebar, tinggi);

  if (cover && props.format === "feed") {
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.drawImage(cover, 0, 0, lebar, 510);
    ctx.restore();
    ctx.fillStyle = warna.latar;
    ctx.globalAlpha = 0.82;
    ctx.fillRect(0, 0, lebar, 510);
    ctx.globalAlpha = 1;
  }

  gambarLogo(ctx, warna.aksen, 100, 112);
  ctx.fillStyle = warna.teks;
  ctx.font = "700 32px Arial, sans-serif";
  ctx.fillText("INFO MARHAEN", 155, 108);
  ctx.font = "400 20px Arial, sans-serif";
  ctx.fillStyle = warna.sekunder;
  ctx.fillText("MEDIA PERGERAKAN GMNI", 155, 140);

  ctx.fillStyle = warna.aksen;
  ctx.fillRect(72, tinggi - 300, 125, 10);
  ctx.fillStyle = warna.sekunder;
  ctx.font = "700 24px Arial, sans-serif";
  ctx.fillText(teksDenganBatas(ctx, props.kategori.toUpperCase(), lebar - 144), 72, tinggi - 245);
  ctx.fillStyle = warna.teks;
  const ukuranJudul = props.format === "story" ? 58 : 54;
  ctx.font = `700 ${ukuranJudul}px Georgia, "Times New Roman", serif`;
  const semuaBarisJudul = baris(ctx, props.judul, lebar - 144);
  const batasBarisJudul = props.format === "story" ? 5 : 4;
  const judul = semuaBarisJudul.slice(0, batasBarisJudul);
  if (semuaBarisJudul.length > batasBarisJudul) judul[judul.length - 1] = teksDenganBatas(ctx, `${judul[judul.length - 1]} ${semuaBarisJudul[batasBarisJudul]}`, lebar - 144);
  judul.forEach((teks, index) => ctx.fillText(teks, 72, tinggi - 185 + index * (ukuranJudul * 1.18)));
  ctx.fillStyle = warna.sekunder;
  ctx.font = "400 24px Arial, sans-serif";
  const ringkasan = baris(ctx, props.ringkasan || "Baca selengkapnya di Info Marhaen.", lebar - 144).slice(0, 2);
  ringkasan.forEach((teks, index) => ctx.fillText(teks, 72, 220 + index * 34));
  ctx.font = "700 22px Arial, sans-serif";
  ctx.fillText(`Oleh ${baris(ctx, props.penulis, lebar - 144)[0]}`, 72, tinggi - 52);
  ctx.font = "400 20px Arial, sans-serif";
  const urlPendek = teksDenganBatas(ctx, props.url.replace(/^https?:\/\//, ""), 430);
  ctx.fillText(urlPendek, lebar - 72 - ctx.measureText(urlPendek).width, tinggi - 52);
}

export const ArticleShareCardCanvas = forwardRef<ArticleShareCardCanvasHandle, ArticleShareCardCanvasProps>(function ArticleShareCardCanvas(props, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const coverRef = useRef<HTMLImageElement | null>(null);
  const siapRef = useRef(false);
  const onReadyRef = useRef(props.onReady);
  onReadyRef.current = props.onReady;
  const renderProps = useMemo(() => ({
    judul: props.judul,
    ringkasan: props.ringkasan,
    kategori: props.kategori,
    penulis: props.penulis,
    url: props.url,
    gambar: props.gambar,
    format: props.format,
    tema: props.tema,
  }), [props.judul, props.ringkasan, props.kategori, props.penulis, props.url, props.gambar, props.format, props.tema]);
  useImperativeHandle(ref, () => ({
    toBlob: () => new Promise((resolve) => {
      if (!canvasRef.current || !siapRef.current) { resolve(null); return; }
      canvasRef.current.toBlob(resolve, "image/png");
    }),
  }));
  useEffect(() => {
    let aktif = true;
    siapRef.current = false;
    onReadyRef.current?.(false);
    const render = () => {
      if (!aktif || !canvasRef.current) return;
      gambarKartu(canvasRef.current, renderProps, coverRef.current);
      siapRef.current = true;
      onReadyRef.current?.(true);
    };
    // Render immediately without the cover so the preview never appears blank.
    coverRef.current = null;
    render();
    if (renderProps.gambar) {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => { coverRef.current = image; render(); };
      image.onerror = () => { coverRef.current = null; render(); };
      image.src = renderProps.gambar;
      return () => { aktif = false; image.onload = null; image.onerror = null; };
    }
    return () => { aktif = false; };
  }, [renderProps]);
  return <canvas ref={canvasRef} aria-busy={!siapRef.current} aria-label="Pratinjau kartu artikel" className="block h-auto w-full border-2 border-hitam-900 shadow-[6px_6px_0_#141414]" />;
});
