"use client";

import Image from "next/image";
import { useState, useEffect } from "react";

/**
 * Hero gambar artikel dengan fallback aman.
 * Jika gambar gagal dimuat (404, diblokir optimizer, dll.), tampilkan LogoGMNI
 * sebagai pengganti agar tidak tampil kotak hitam kosong.
 */
export function HeroGambarArtikel({
  src,
  judul,
  aspect = "16/9",
  sizes = "(min-width: 1024px) 72vw, 100vw",
  preload = false,
  classNameGambar,
}: {
  src: string | null;
  judul: string;
  aspect?: "16/9" | "16/10";
  sizes?: string;
  preload?: boolean;
  classNameGambar?: string;
}) {
  const [srcGagal, setSrcGagal] = useState<string | null>(null);
  const [cobaLagi, setCobaLagi] = useState<boolean>(false);

  const aspectClass = aspect === "16/9" ? "aspect-[16/9] rounded-xl" : "aspect-[16/10]";
  const className = `relative ${aspectClass} overflow-hidden bg-hitam-100`;
  const logoClassName = aspect === "16/9" ? "h-16 w-16 opacity-60" : "h-12 w-12 opacity-60";

  // Setelah gambar gagal, coba muat kembali setelah 3 detik
  useEffect(() => {
    if (srcGagal === src && src !== null) {
      const timer = setTimeout(() => {
        setSrcGagal(null);
        setCobaLagi(true);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [srcGagal, src]);

  if (!src) {
    return (
      <div className={className}>
        <div className="absolute inset-0 grid place-items-center bg-hitam-100">
          <div className="text-center px-4">
            <div className="mx-auto h-14 w-14 rounded-full border-4 border-hitam-300 flex items-center justify-center">
              <span className="text-hitam-500 font-mono text-sm font-bold">GMNI</span>
            </div>
            <p className="mt-3 text-xs font-mono text-hitam-400 uppercase tracking-tighter">
              Gambar tidak tersedia
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Jika sudah mencoba muat kembali dan src masih sama, tampilkan fallback
  if (cobaLagi && srcGagal === src) {
    return (
      <div className={className}>
        <div className="absolute inset-0 grid place-items-center bg-hitam-100">
          <div className="text-center px-4">
            <div className="mx-auto h-14 w-14 rounded-full border-4 border-hitam-300 flex items-center justify-center">
              <span className="text-hitam-500 font-mono text-sm font-bold">GMNI</span>
            </div>
            <p className="mt-3 text-xs font-mono text-hitam-400 uppercase tracking-tighter">
              Gambar tidak tersedia
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      <Image
        src={src}
        alt={judul}
        fill
        sizes={sizes}
        preload={preload}
        className={`object-cover ${classNameGambar ?? ""}`}
        onError={() => setSrcGagal(src)}
      />
    </div>
  );
}
