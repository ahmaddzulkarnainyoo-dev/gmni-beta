"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArticleShareDialog } from "@/components/publik/ArticleShareDialog";
import { bagikanNative, platformShareLinks, salinTeks } from "@/lib/share";

type Props = { judul: string; ringkasan?: string | null; kategori: string; penulis: string; gambar?: string | null; url: string };

export function TombolBagikan({ judul, ringkasan, kategori, penulis, gambar, url }: Props) {
  const [terbuka, setTerbuka] = useState(false);
  const [dialogTerbuka, setDialogTerbuka] = useState(false);
  const [nativeTersedia, setNativeTersedia] = useState(false);
  const [status, setStatus] = useState("");
  const pemicuRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const whatsapp = platformShareLinks({ title: judul, url }).find((tautan) => tautan.nama === "WhatsApp");

  const tutupMenu = useCallback((kembalikanFokus = true) => {
    setTerbuka(false);
    if (kembalikanFokus) window.requestAnimationFrame(() => pemicuRef.current?.focus());
  }, []);

  useEffect(() => {
    setNativeTersedia(typeof navigator.share === "function");
  }, []);

  useEffect(() => {
    if (!terbuka) return;
    const tutupDiLuar = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node) && !pemicuRef.current?.contains(event.target as Node)) tutupMenu(false);
    };
    const tekanEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        tutupMenu();
      }
    };
    document.addEventListener("mousedown", tutupDiLuar);
    document.addEventListener("keydown", tekanEscape);
    return () => {
      document.removeEventListener("mousedown", tutupDiLuar);
      document.removeEventListener("keydown", tekanEscape);
    };
  }, [terbuka, tutupMenu]);

  async function salin() {
    const berhasil = await salinTeks(url);
    setStatus(berhasil ? "Tautan artikel disalin." : "Tautan belum dapat disalin. Coba lagi.");
    tutupMenu();
  }

  async function bagikanLewatPerangkat() {
    const berhasil = await bagikanNative({ title: judul, text: `Baca artikel: ${judul}`, url });
    setStatus(berhasil ? "Artikel siap dibagikan." : "Berbagi dibatalkan atau tidak tersedia.");
    tutupMenu();
  }

  function bukaKartu() {
    setTerbuka(false);
    setDialogTerbuka(true);
  }

  return (
    <div className="relative flex items-center">
      <button
        ref={pemicuRef}
        type="button"
        onClick={() => { setStatus(""); setTerbuka((value) => !value); }}
        aria-expanded={terbuka}
        aria-controls="menu-bagikan-artikel"
        className="article-share-trigger"
      >
        <IkonBagikan />
        <span>Bagikan</span>
      </button>
      {terbuka && (
        <div id="menu-bagikan-artikel" ref={menuRef} className="article-share-menu" role="group" aria-label="Cara membagikan artikel">
          {nativeTersedia && <button type="button" onClick={bagikanLewatPerangkat}>Bagikan lewat aplikasi…</button>}
          <button type="button" onClick={salin}>Salin tautan</button>
          {whatsapp && <a href={whatsapp.href} target="_blank" rel="noopener noreferrer" onClick={() => tutupMenu()}>WhatsApp</a>}
          <button type="button" onClick={bukaKartu}>Buat kartu artikel</button>
        </div>
      )}
      <span className="sr-only" role="status" aria-live="polite">{status}</span>
      <ArticleShareDialog
        terbuka={dialogTerbuka}
        judul={judul}
        ringkasan={ringkasan}
        kategori={kategori}
        penulis={penulis}
        gambar={gambar}
        url={url}
        onTutup={() => {
          setDialogTerbuka(false);
          window.requestAnimationFrame(() => pemicuRef.current?.focus());
        }}
      />
    </div>
  );
}

function IkonBagikan() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" />
      <path d="m8.3 10.8 7.3-4.4M8.3 13.2l7.3 4.4" />
    </svg>
  );
}
