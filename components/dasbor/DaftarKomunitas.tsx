"use client";

import { useState } from "react";
import Link from "next/link";

type RuangIsu = {
  id: string;
  nama: string;
  deskripsi: string;
  aturan: string;
  tag: string;
  jumlahAnggota: number;
  sudahGabung: boolean;
};

export function DaftarKomunitas({ ruang: awal, fokusIsu }: { ruang: RuangIsu[]; fokusIsu?: string }) {
  const [ruang, setRuang] = useState(awal);
  const [memuatId, setMemuatId] = useState<string | null>(null);
  const [eror, setEror] = useState<string | null>(null);

  async function ubahKeanggotaan(item: RuangIsu) {
    setMemuatId(item.id);
    setEror(null);
    try {
      const response = await fetch(`/api/komunitas/${item.id}/anggota`, {
        method: item.sudahGabung ? "DELETE" : "POST",
      });
      const data = (await response.json()) as { error?: string; ok?: boolean };
      if (!response.ok || !data.ok) {
        setEror(data.error ?? "Keanggotaan ruang gagal diperbarui.");
        return;
      }
      setRuang((items) =>
        items.map((ruangSaatIni) =>
          ruangSaatIni.id === item.id
            ? {
                ...ruangSaatIni,
                sudahGabung: !item.sudahGabung,
                jumlahAnggota: Math.max(
                  0,
                  ruangSaatIni.jumlahAnggota + (item.sudahGabung ? -1 : 1),
                ),
              }
            : ruangSaatIni,
        ),
      );
    } catch {
      setEror("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setMemuatId(null);
    }
  }

  if (ruang.length === 0) {
    return (
      <div className="border-2 border-dashed border-hitam-300 bg-white px-5 py-10 text-center">
        <h2 className="font-serif text-xl font-bold text-hitam-900">{fokusIsu ? `Belum ada ruang aktif untuk isu ${fokusIsu}` : "Belum ada ruang isu"}</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-hitam-500">
          {fokusIsu
            ? "Kamu tetap bisa membaca tulisan dan gagasan kader tentang isu ini."
            : "Pengelola akan membuka ruang setelah ada moderator dan tujuan diskusi yang jelas."}
        </p>
        <Link
          href={fokusIsu ? `/cari?q=${encodeURIComponent(fokusIsu)}` : "/dasbor/feed"}
          className="mt-5 inline-flex min-h-11 items-center justify-center bg-gmnimerah-600 px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-gmnimerah-700"
        >
          {fokusIsu ? "Cari tulisan tentang isu ini" : "Sementara, lihat Suara Kader"}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {eror && (
        <p role="alert" className="border-2 border-gmnimerah-500 bg-gmnimerah-50 px-3 py-2 text-sm font-semibold text-gmnimerah-700">
          {eror}
        </p>
      )}
      <ul className="grid gap-4 md:grid-cols-2">
        {ruang.map((item) => (
          <li key={item.id} className="flex flex-col border-2 border-hitam-900 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-600">
                  Isu · {item.tag}
                </p>
                <h2 className="mt-1 font-serif text-xl font-bold text-hitam-900">{item.nama}</h2>
              </div>
              <span className="shrink-0 border border-hitam-300 px-2 py-1 font-mono text-[10px] text-hitam-600">
                {item.jumlahAnggota} kader
              </span>
            </div>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-hitam-600">{item.deskripsi}</p>
            <details className="mt-3 border-t border-hitam-200 pt-3">
              <summary className="cursor-pointer font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gmnimerah-500">
                Aturan ruang
              </summary>
              <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-hitam-600">{item.aturan}</p>
            </details>
            <button
              type="button"
              onClick={() => void ubahKeanggotaan(item)}
              disabled={memuatId !== null}
              aria-pressed={item.sudahGabung}
              className={`mt-4 min-h-11 w-full px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-widest transition-colors disabled:opacity-50 ${
                item.sudahGabung
                  ? "border-2 border-hitam-900 text-hitam-900 hover:bg-kertas-200"
                  : "bg-gmnimerah-600 text-white hover:bg-gmnimerah-700"
              }`}
            >
              {memuatId === item.id
                ? "Menyimpan…"
                : item.sudahGabung
                  ? "Keluar dari ruang"
                  : "Gabung ke ruang"}
            </button>
            {item.sudahGabung && (
              <Link
                href={`/dasbor/komunitas/${item.id}`}
                className="mt-2 inline-flex min-h-10 items-center justify-center border border-hitam-300 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-800 hover:border-hitam-900"
              >
                Lihat agenda
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
