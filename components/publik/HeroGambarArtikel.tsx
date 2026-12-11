"use client";

import Image from "next/image";
import { useState } from "react";
import { LogoGMNI } from "@/components/brand/LogoGMNI";

/**
 * Hero gambar artikel dengan fallback aman.
 * Jika gambar kosong atau gagal dimuat, tampilkan fallback editorial bermerek.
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

  const aspectClass = aspect === "16/9" ? "aspect-[16/9] rounded-xl" : "aspect-[16/10]";
  const className = `relative ${aspectClass} overflow-hidden bg-hitam-100`;
  if (!src || srcGagal === src) {
    return (
      <div aria-hidden="true" className={`${className} bg-kertas-200`}>
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute inset-y-0 left-0 w-[5px] bg-gmnimerah-500" />
          <div className="absolute -right-5 -top-8 h-40 w-40 rotate-12 border border-hitam-900/10 sm:h-56 sm:w-56" />
          <div className="absolute -right-1 -top-4 h-32 w-32 rotate-12 border border-hitam-900/10 sm:h-44 sm:w-44" />
          <div className="flex h-full flex-col justify-between p-5 sm:p-8">
            <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-hitam-600 sm:text-xs">
              <LogoGMNI className="h-6 w-6" label="" />
              <span>Info Marhaen</span>
            </div>
            <div className="relative z-10 max-w-[80%]">
              <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-gmnimerah-700 sm:text-[10px]">
                Suara rakyat kecil
              </p>
              <p className="mt-2 font-serif text-xl font-bold leading-tight text-hitam-900 sm:text-3xl">
                Bersuara untuk Marhaen.
              </p>
            </div>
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
