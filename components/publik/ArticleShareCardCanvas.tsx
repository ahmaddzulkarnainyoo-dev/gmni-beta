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
  onCoverError?: (failed: boolean) => void;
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

function gambarLogo(ctx: CanvasRenderingContext2D, logo: HTMLImageElement | null, x: number, y: number, ukuran: number) {
  if (!logo?.complete || !logo.naturalWidth) return;
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(x + ukuran / 2, y + ukuran / 2, ukuran / 2 + 6, 0, Math.PI * 2);
  ctx.fill();
  const skala = Math.min(ukuran / logo.naturalWidth, ukuran / logo.naturalHeight);
  const lebar = logo.naturalWidth * skala;
  const tinggi = logo.naturalHeight * skala;
  ctx.drawImage(logo, x, y, lebar, tinggi);
  ctx.restore();
}

function gambarCover(ctx: CanvasRenderingContext2D, cover: HTMLImageElement, x: number, y: number, lebar: number, tinggi: number, overlay: string) {
  const rasioSumber = cover.naturalWidth / cover.naturalHeight;
  const rasioTujuan = lebar / tinggi;
  let sumberX = 0;
  let sumberY = 0;
  let sumberLebar = cover.naturalWidth;
  let sumberTinggi = cover.naturalHeight;
  if (rasioSumber > rasioTujuan) {
    sumberLebar = cover.naturalHeight * rasioTujuan;
    sumberX = (cover.naturalWidth - sumberLebar) / 2;
  } else {
    sumberTinggi = cover.naturalWidth / rasioTujuan;
    sumberY = (cover.naturalHeight - sumberTinggi) / 2;
  }
  ctx.save();
  ctx.drawImage(cover, sumberX, sumberY, sumberLebar, sumberTinggi, x, y, lebar, tinggi);
  ctx.fillStyle = overlay;
  ctx.fillRect(x, y, lebar, tinggi);
  ctx.restore();
}

function gambarKartu(canvas: HTMLCanvasElement, props: ArticleShareCardCanvasProps, cover?: HTMLImageElement | null, logo?: HTMLImageElement | null) {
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

  const story = props.format === "story";
  const bergambar = Boolean(cover);
  const margin = story ? 78 : 72;
  const sisiLogo = story ? 92 : 78;
  const headerTinggi = story ? 202 : 174;
  const footerY = tinggi - (story ? 84 : 70);
  const lebarTeks = lebar - margin * 2;

  // The four compositions share a visual system, not a forced single layout.
  if (bergambar) {
    const heroY = headerTinggi;
    const heroTinggi = story ? 650 : 474;
    gambarCover(ctx, cover!, 0, heroY, lebar, heroTinggi, "#14141438");
    ctx.fillStyle = warna.latar;
    ctx.fillRect(0, 0, lebar, headerTinggi);
    gambarLogo(ctx, logo ?? null, margin, 42, sisiLogo);
    ctx.fillStyle = warna.teks;
    ctx.font = `800 ${story ? 34 : 31}px Arial, sans-serif`;
    ctx.fillText("INFO MARHAEN", margin + sisiLogo + 20, 87);
    ctx.font = `600 ${story ? 20 : 18}px Arial, sans-serif`;
    ctx.fillStyle = warna.sekunder;
    ctx.fillText("MEDIA PERGERAKAN GMNI", margin + sisiLogo + 20, 119);
    ctx.fillStyle = warna.latar;
    ctx.fillRect(0, heroY + heroTinggi, lebar, tinggi - heroY - heroTinggi);

    const kategoriY = heroY + heroTinggi + (story ? 84 : 70);
    ctx.fillStyle = warna.aksen;
    ctx.fillRect(margin, kategoriY - 30, 96, 8);
    ctx.font = "700 23px Arial, sans-serif";
    ctx.fillStyle = warna.sekunder;
    ctx.fillText(teksDenganBatas(ctx, props.kategori.toLocaleUpperCase("id-ID"), lebarTeks), margin, kategoriY + 12);
    const headlineTop = kategoriY + (story ? 96 : 82);
    gambarHeadline(ctx, props.judul, margin, headlineTop, lebarTeks, footerY - 58 - headlineTop, warna.teks, story ? 78 : 76, story ? 52 : 48, story ? 7 : 5);
  } else {
    // Type-led artwork replaces the missing photograph with deliberate editorial geometry.
    const pitaTinggi = story ? 390 : 300;
    ctx.fillStyle = warna.aksen;
    ctx.fillRect(0, 0, lebar, pitaTinggi);
    ctx.fillStyle = "#ffffff18";
    ctx.beginPath();
    ctx.moveTo(lebar * 0.55, 0); ctx.lineTo(lebar, 0); ctx.lineTo(lebar, pitaTinggi); ctx.closePath(); ctx.fill();
    gambarLogo(ctx, logo ?? null, margin, story ? 62 : 48, sisiLogo);
    ctx.fillStyle = props.tema === "merah" ? "#ffffff" : "#ffffff";
    ctx.font = `800 ${story ? 34 : 31}px Arial, sans-serif`;
    ctx.fillText("INFO MARHAEN", margin + sisiLogo + 20, story ? 110 : 96);
    ctx.font = `600 ${story ? 20 : 18}px Arial, sans-serif`;
    ctx.fillStyle = "#ffffffd9";
    ctx.fillText("MEDIA PERGERAKAN GMNI", margin + sisiLogo + 20, story ? 142 : 128);
    ctx.font = `700 ${story ? 26 : 22}px Arial, sans-serif`;
    ctx.fillText("GAGASAN • PERJUANGAN • PERUBAHAN", margin, story ? 300 : 244);
    ctx.fillStyle = warna.latar;
    ctx.fillRect(0, pitaTinggi, lebar, tinggi - pitaTinggi);
    const kategoriY = pitaTinggi + (story ? 104 : 88);
    ctx.fillStyle = warna.aksen;
    ctx.fillRect(margin, kategoriY - 30, 96, 8);
    ctx.font = "700 23px Arial, sans-serif";
    ctx.fillStyle = warna.sekunder;
    ctx.fillText(teksDenganBatas(ctx, props.kategori.toLocaleUpperCase("id-ID"), lebarTeks), margin, kategoriY + 12);
    const headlineTop = kategoriY + (story ? 94 : 78);
    gambarHeadline(ctx, props.judul, margin, headlineTop, lebarTeks, footerY - 58 - headlineTop, warna.teks, story ? 94 : 88, story ? 60 : 56, story ? 10 : 7);
  }

  ctx.fillStyle = warna.aksen;
  ctx.fillRect(margin, tinggi - (story ? 174 : 148), lebarTeks, 3);
  ctx.font = `700 ${story ? 22 : 20}px Arial, sans-serif`;
  ctx.fillStyle = warna.teks;
  const penulis = teksDenganBatas(ctx, `Oleh ${props.penulis}`, lebarTeks * 0.56);
  ctx.fillText(penulis, margin, tinggi - (story ? 124 : 108));
  ctx.font = `400 ${story ? 20 : 18}px Arial, sans-serif`;
  const urlPendek = teksDenganBatas(ctx, props.url.replace(/^https?:\/\//, ""), lebarTeks * 0.43);
  ctx.fillStyle = warna.sekunder;
  ctx.fillText(urlPendek, margin, tinggi - (story ? 86 : 76));
}

function gambarHeadline(ctx: CanvasRenderingContext2D, teks: string, x: number, y: number, lebar: number, tinggi: number, warna: string, ukuranAwal: number, ukuranMinimum: number, maxBaris: number) {
  let ukuran = ukuranAwal;
  let barisJudul: string[] = [];
  while (ukuran > ukuranMinimum) {
    ctx.font = `800 ${ukuran}px Georgia, "Times New Roman", serif`;
    barisJudul = baris(ctx, teks, lebar);
    if (barisJudul.length <= maxBaris && barisJudul.length * ukuran * 1.12 <= tinggi) break;
    ukuran -= 2;
  }
  ctx.font = `800 ${ukuran}px Georgia, "Times New Roman", serif`;
  barisJudul = baris(ctx, teks, lebar);
  const tinggiBaris = ukuran * 1.12;
  const muat = Math.max(1, Math.min(maxBaris, Math.floor(tinggi / tinggiBaris)));
  const potong = barisJudul.length > muat;
  const tampilan = barisJudul.slice(0, muat);
  if (potong && tampilan.length) tampilan[tampilan.length - 1] = teksDenganBatas(ctx, `${tampilan[tampilan.length - 1].replace(/[\s.,;:!?-]+$/, "")}…`, lebar);
  ctx.fillStyle = warna;
  tampilan.forEach((barisTeks, index) => ctx.fillText(barisTeks, x, y + ukuran + index * tinggiBaris));
}

export const ArticleShareCardCanvas = forwardRef<ArticleShareCardCanvasHandle, ArticleShareCardCanvasProps>(function ArticleShareCardCanvas(props, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const coverRef = useRef<HTMLImageElement | null>(null);
  const logoRef = useRef<HTMLImageElement | null>(null);
  const siapRef = useRef(false);
  const onReadyRef = useRef(props.onReady);
  const onCoverErrorRef = useRef(props.onCoverError);
  onReadyRef.current = props.onReady;
  onCoverErrorRef.current = props.onCoverError;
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
    let logoSiap = false;
    let coverSiap = !renderProps.gambar;
    const render = () => {
      if (!aktif || !canvasRef.current) return;
      gambarKartu(canvasRef.current, renderProps, coverRef.current, logoRef.current);
      const siap = logoSiap && coverSiap;
      siapRef.current = siap;
      onReadyRef.current?.(siap);
    };
    // Render immediately without the cover so the preview never appears blank.
    coverRef.current = null;
    logoRef.current = null;
    onCoverErrorRef.current?.(false);
    render();
    const logo = new Image();
    logo.onload = () => { if (aktif) { logoRef.current = logo; logoSiap = true; render(); } };
    logo.onerror = () => { if (aktif) { logoSiap = true; render(); } };
    logo.src = "/logo.png";
    let image: HTMLImageElement | null = null;
    if (renderProps.gambar) {
      image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => { if (aktif) { coverRef.current = image; coverSiap = true; onCoverErrorRef.current?.(false); render(); } };
      image.onerror = () => { if (aktif) { coverRef.current = null; coverSiap = true; onCoverErrorRef.current?.(true); render(); } };
      image.src = renderProps.gambar;
    }
    return () => { aktif = false; if (image) { image.onload = null; image.onerror = null; } logo.onload = null; logo.onerror = null; };
  }, [renderProps]);
  return <canvas ref={canvasRef} aria-busy={!siapRef.current} aria-label="Pratinjau kartu artikel" className="block h-auto w-full border-2 border-hitam-900 shadow-[6px_6px_0_#141414]" />;
});
