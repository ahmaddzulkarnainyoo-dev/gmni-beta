"use client";

import { useEffect, useRef, useState } from "react";
import { ArticleShareCardCanvas, type ArticleShareCardCanvasHandle } from "@/components/publik/ArticleShareCardCanvas";
import { Spinner } from "@/components/ui/Spinner";
import { bagikanNative, blobMenjadiFile, platformShareLinks } from "@/lib/share";

type Props = {
  terbuka: boolean;
  judul: string;
  ringkasan?: string | null;
  kategori: string;
  penulis: string;
  url: string;
  gambar?: string | null;
  onTutup: () => void;
};

export function ArticleShareDialog({ terbuka, judul, ringkasan, kategori, penulis, url, gambar, onTutup }: Props) {
  const canvasRef = useRef<ArticleShareCardCanvasHandle>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const tombolTutupRef = useRef<HTMLButtonElement>(null);
  const fokusSebelumnyaRef = useRef<HTMLElement | null>(null);
  const [tema, setTema] = useState<"kertas" | "merah" | "gelap">("kertas");
  const [format, setFormat] = useState<"feed" | "story">("feed");
  const [status, setStatus] = useState("");
  const [canvasSiap, setCanvasSiap] = useState(false);
  const [gambarGagal, setGambarGagal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mounted, setMounted] = useState(terbuka);

  useEffect(() => {
    if (!terbuka) {
      const timer = window.setTimeout(() => setMounted(false), 220);
      return () => window.clearTimeout(timer);
    }

    fokusSebelumnyaRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const mountTimer = window.setTimeout(() => {
      setMounted(true);
      window.requestAnimationFrame(() => tombolTutupRef.current?.focus());
    }, 0);
    const tekanKeyboard = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onTutup();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const fokusable = dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], select:not([disabled])");
      if (!fokusable.length) return;
      const pertama = fokusable[0];
      const terakhir = fokusable[fokusable.length - 1];
      if (event.shiftKey && document.activeElement === pertama) {
        event.preventDefault();
        terakhir.focus();
      } else if (!event.shiftKey && document.activeElement === terakhir) {
        event.preventDefault();
        pertama.focus();
      }
    };

    document.addEventListener("keydown", tekanKeyboard);
    const overflowSebelumnya = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(mountTimer);
      document.removeEventListener("keydown", tekanKeyboard);
      document.body.style.overflow = overflowSebelumnya;
      fokusSebelumnyaRef.current?.focus();
    };
  }, [terbuka, onTutup]);

  async function ambilBlob() {
    const hasil = await canvasRef.current?.toBlob();
    if (!hasil) setStatus("Card belum siap. Coba lagi.");
    return hasil;
  }

  async function jalankan(aksi: () => Promise<void>) {
    if (busy || !canvasSiap) return;
    setBusy(true);
    setStatus("");
    try {
      await aksi();
    } catch {
      setStatus("Aksi belum berhasil. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function unduh() {
    await jalankan(async () => {
      const hasil = await ambilBlob();
      if (!hasil) return;
      const href = URL.createObjectURL(hasil);
      const link = document.createElement("a");
      link.href = href;
      link.download = `share-${judul.toLowerCase().replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "artikel"}.png`;
      link.click();
      URL.revokeObjectURL(href);
      setStatus("Card berhasil diunduh.");
    });
  }

  async function bagikan() {
    await jalankan(async () => {
      const hasil = await ambilBlob();
      if (!hasil) return;
      const sukses = await bagikanNative({ title: judul, text: `Baca artikel: ${judul}`, url, file: blobMenjadiFile(hasil, "card-artikel.png") });
      setStatus(sukses ? "Card dan link siap dibagikan." : "Perangkat tidak mendukung kirim gambar langsung. Unduh card lalu lampirkan di WhatsApp.");
    });
  }

  const whatsapp = platformShareLinks({ title: judul, url }).find((tautan) => tautan.nama === "WhatsApp");
  if (!mounted) return null;

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center bg-hitam-900/70 p-4 transition-opacity duration-200 motion-reduce:transition-none ${terbuka ? "opacity-100" : "opacity-0"}`} role="presentation" onMouseDown={onTutup}>
      <section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="judul-share-artikel" className={`max-h-[95vh] w-full max-w-lg overflow-y-auto border-2 border-hitam-900 bg-kertas-100 p-4 shadow-[8px_8px_0_#141414] transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none ${terbuka ? "translate-y-0 scale-100 opacity-100" : "translate-y-2 scale-[.98] opacity-0"}`} onMouseDown={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-600">Bagikan artikel</p>
            <h2 id="judul-share-artikel" className="mt-1 font-serif text-2xl font-extrabold text-hitam-900">Bawa ceritanya lebih jauh</h2>
          </div>
          <button ref={tombolTutupRef} type="button" onClick={onTutup} className="border border-hitam-300 px-2 py-1 font-mono text-xs font-bold transition-colors hover:border-gmnimerah-500 hover:text-gmnimerah-600 active:translate-y-px" aria-label="Tutup bagikan artikel">×</button>
        </div>
        <p className="mt-2 text-sm text-hitam-600">Bagikan card beridentitas Info Marhaen atau kirim link artikelnya.</p>
        <div className="relative mt-5 flex justify-center bg-kertas-200 p-3 animate-[share-preview-in_180ms_ease-out] motion-reduce:animate-none">
          <ArticleShareCardCanvas key={`${tema}-${format}`} ref={canvasRef} judul={judul} ringkasan={ringkasan} kategori={kategori} penulis={penulis} url={url} gambar={gambar} tema={tema} format={format} onReady={setCanvasSiap} onCoverError={setGambarGagal} />
          <span className={`pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 bg-hitam-900/80 px-2 py-1 font-mono text-[10px] text-white transition-opacity duration-150 motion-reduce:transition-none ${canvasSiap ? "opacity-0" : "opacity-100"}`} role="status">Menyiapkan card…</span>
        </div>
        {gambarGagal && <p className="mt-2 border-l-2 border-gmnimerah-500 px-2 font-mono text-[10px] text-hitam-500" role="status">Gambar cover tidak dapat dimuat; card tetap dibuat dengan latar tema.</p>}
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <label className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-500">Tema<select value={tema} onChange={(event) => setTema(event.target.value as typeof tema)} className="mt-1 block w-full border border-hitam-300 bg-white p-2 text-sm normal-case tracking-normal text-hitam-900 transition-colors focus:border-gmnimerah-500" disabled={busy}><option value="kertas">Kertas</option><option value="merah">Merah GMNI</option><option value="gelap">Gelap</option></select></label>
          <label className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-500">Format<select value={format} onChange={(event) => setFormat(event.target.value as typeof format)} className="mt-1 block w-full border border-hitam-300 bg-white p-2 text-sm normal-case tracking-normal text-hitam-900 transition-colors focus:border-gmnimerah-500" disabled={busy}><option value="feed">Feed 4:5</option><option value="story">Story 9:16</option></select></label>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={bagikan} disabled={!canvasSiap || busy} className="inline-flex items-center gap-2 bg-gmnimerah-600 px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wide text-white transition-colors hover:bg-gmnimerah-700 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50">{busy && <Spinner className="h-3.5 w-3.5" />}{busy ? "Memproses…" : "Bagikan card"}</button>
          {whatsapp && <a href={whatsapp.href} target="_blank" rel="noopener noreferrer" className="border border-hitam-300 px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wide text-hitam-700 transition-colors hover:border-gmnimerah-500 active:translate-y-px">Kirim link ke WhatsApp</a>}
          <button type="button" onClick={unduh} disabled={!canvasSiap || busy} className="border border-hitam-300 px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wide text-hitam-700 transition-colors hover:border-gmnimerah-500 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50">Unduh PNG</button>
        </div>
        {status && <p className="mt-3 font-mono text-xs text-hitam-500" aria-live="polite">{status}</p>}
      </section>
    </div>
  );
}
