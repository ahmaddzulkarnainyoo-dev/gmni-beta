"use client";

import Image from "next/image";
import { useState } from "react";
import { LogoGMNI } from "@/components/brand/LogoGMNI";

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
}: {
  src: string | null;
  judul: string;
  aspect?: "16/9" | "16/10";
  sizes?: string;
  preload?: boolean;
}) {
  const [srcGagal, setSrcGagal] = useState<string | null>(null);

  const aspectClass = aspect === "16/9" ? "aspect-[16/9] rounded-xl" : "aspect-[16/10]";
  const className = `relative ${aspectClass} overflow-hidden bg-hitam-100`;
  const logoClassName = aspect === "16/9" ? "h-16 w-16 opacity-60" : "h-12 w-12 opacity-60";

  if (!src || srcGagal === src) {
    return (
      <div className={className}>
        <div className="absolute inset-0 grid place-items-center bg-hitam-900">
          <LogoGMNI warne="putih" className={logoClassName} />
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
        className="object-cover"
        onError={() => setSrcGagal(src)}
      />
    </div>
  );
}