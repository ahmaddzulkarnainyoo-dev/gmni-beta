"use client";

import { useEffect, useRef, useState } from "react";
import { bagikanNative, platformShareLinks, salinTeks } from "@/lib/share";
import { ArticleShareDialog } from "@/components/publik/ArticleShareDialog";
import { Spinner } from "@/components/ui/Spinner";

type Props = { judul: string; ringkasan?: string | null; kategori: string; penulis: string; gambar?: string | null; url: string };

export function TombolBagikan({ judul, ringkasan, kategori, penulis, gambar, url }: Props) {
  const [terbuka, setTerbuka] = useState(false);
  const [dialogTerbuka, setDialogTerbuka] = useState(false);
  const [tersalin, setTersalin] = useState(false);
  const [nativeTersedia, setNativeTersedia] = useState(false);
  const [nativeBusy, setNativeBusy] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const id = window.setTimeout(() => {
      setNativeTersedia(typeof navigator.share === "function");
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!terbuka) return;
    const tutupDiLuar = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setTerbuka(false);
    };
    const tekanEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setTerbuka(false); };
    document.addEventListener("mousedown", tutupDiLuar);
    document.addEventListener("keydown", tekanEscape);
    return () => {
      document.removeEventListener("mousedown", tutupDiLuar);
      document.removeEventListener("keydown", tekanEscape);
    };
  }, [terbuka]);

  async function salin() {
    if (!(await salinTeks(url))) return;
    setTersalin(true);
    window.setTimeout(() => setTersalin(false), 2200);
  }
  async function nativeShare() {
    if (nativeBusy) return;
    setNativeBusy(true);
    await bagikanNative({ title: judul, text: `Baca artikel: ${judul}`, url });
    setNativeBusy(false);
  }

  return <div className="relative flex flex-wrap items-center gap-2">
    <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-500">Bagikan</span>
    <button type="button" onClick={() => setDialogTerbuka(true)} className="min-h-11 rounded-sm bg-gmnimerah-600 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-gmnimerah-700 active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600">Buat kartu</button>
    <button type="button" onClick={() => setTerbuka((value) => !value)} aria-expanded={terbuka} aria-controls="menu-pilihan-share" className="min-h-11 rounded-sm border border-hitam-300 bg-kertas-100 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wide text-hitam-700 transition-colors hover:border-gmnimerah-500 hover:text-gmnimerah-600 active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600">Pilihan berbagi</button>
    {nativeTersedia && <button type="button" onClick={nativeShare} disabled={nativeBusy} className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-gmnimerah-600 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-gmnimerah-700 active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600 disabled:cursor-not-allowed disabled:opacity-50">{nativeBusy && <Spinner className="h-3.5 w-3.5" />}Bagikan</button>}
    {terbuka && <div id="menu-pilihan-share" ref={menuRef} role="menu" aria-label="Pilihan berbagi artikel" className="absolute left-0 top-full z-30 mt-2 grid min-w-[230px] origin-top gap-1 border-2 border-hitam-900 bg-kertas-100 p-2 shadow-[5px_5px_0_#141414] animate-[share-menu-in_150ms_ease-out] motion-reduce:animate-none">
      {platformShareLinks({ title: judul, url }).map((tautan) => <a key={tautan.nama} href={tautan.href} target="_blank" rel="noopener noreferrer" className="px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wide text-hitam-700 transition-colors hover:bg-gmnimerah-50 hover:text-gmnimerah-700">{tautan.nama}</a>)}
      <button type="button" onClick={salin} className="border-t border-hitam-200 px-3 py-2 text-left font-mono text-[11px] font-bold uppercase tracking-wide text-hitam-700 hover:text-gmnimerah-600">{tersalin ? "Tautan disalin ✓" : "Salin tautan"}</button>
    </div>}
    <span className="sr-only" aria-live="polite">{tersalin ? "Tautan disalin" : ""}</span>
    <ArticleShareDialog terbuka={dialogTerbuka} judul={judul} ringkasan={ringkasan} kategori={kategori} penulis={penulis} gambar={gambar} url={url} onTutup={() => setDialogTerbuka(false)} />
  </div>;
}
