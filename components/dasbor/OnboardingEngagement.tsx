"use client";

import Link from "next/link";
import { useState } from "react";
import { TombolIkuti } from "@/components/publik/TombolIkuti";

type SaranKader = {
  username: string;
  namaLengkap: string;
  daerahAsal: string | null;
};

export function OnboardingEngagement({
  bioLengkap,
  fokusIsuTerpilih,
  jumlahDiikuti,
  sudahBersuara,
  saran,
}: {
  bioLengkap: boolean;
  fokusIsuTerpilih: boolean;
  jumlahDiikuti: number;
  sudahBersuara: boolean;
  saran: SaranKader[];
}) {
  const [diikuti, setDiikuti] = useState(jumlahDiikuti);
  const langkahSelesai = Number(bioLengkap) + Number(diikuti >= 3) + Number(sudahBersuara);
  if (langkahSelesai === 3) return null;

  return (
    <section
      aria-labelledby="langkah-awal-title"
      className="mb-8 border-2 border-hitam-900 bg-white p-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-hitam-200 pb-4">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-600">
            Mulai terhubung
          </p>
          <h2
            id="langkah-awal-title"
            className="mt-1 font-serif text-xl font-extrabold text-hitam-900"
          >
            Langkah awal di jaringan kader
          </h2>
          <p className="mt-1 text-sm text-hitam-500">
            Lengkapi identitas, ikuti kader yang relevan, lalu mulai percakapan.
          </p>
        </div>
        <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-600">
          {langkahSelesai}/3 selesai
        </span>
      </div>

      <ol className="mt-4 grid gap-4 md:grid-cols-3">
        <li className="border border-hitam-200 p-4">
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-500">
            {bioLengkap ? "Selesai" : "Langkah 1"}
          </p>
          <h3 className="mt-2 font-serif font-bold text-hitam-900">Kenalkan dirimu</h3>
          <p className="mt-1 text-sm leading-6 text-hitam-600">
            Bio membantu kader lain mengenal latar dan minatmu.
          </p>
          {!bioLengkap && (
            <Link
              href="/dasbor/pengaturan"
              className="mt-3 inline-block font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 underline"
            >
              Lengkapi profil
            </Link>
          )}
        </li>

        <li className="border border-hitam-200 p-4">
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-500">
            {diikuti >= 3 ? "Selesai" : `Langkah 2 · ${diikuti}/3`}
          </p>
          <h3 className="mt-2 font-serif font-bold text-hitam-900">Ikuti beberapa kader</h3>
          <p className="mt-1 text-sm leading-6 text-hitam-600">
            Saran memakai fokus isu pilihanmu dan hanya mencocokkan topik yang kader lain bagikan di profil.
          </p>
          <Link
            href="/dasbor/pengaturan#fokus-isu"
            className="mt-2 inline-block font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 underline"
          >
            {fokusIsuTerpilih ? "Ubah fokus isu" : "Atur fokus isu (opsional)"}
          </Link>
          {diikuti < 3 && (
            <div className="mt-3 space-y-3">
              {saran.map((kader) => (
                <div key={kader.username} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      href={`/profil/${kader.username}`}
                      className="block truncate text-sm font-bold text-hitam-900 hover:text-gmnimerah-700"
                    >
                      {kader.namaLengkap}
                    </Link>
                    <p className="truncate font-mono text-[10px] uppercase tracking-widest text-hitam-400">
                      {kader.daerahAsal ?? `@${kader.username}`}
                    </p>
                  </div>
                  <TombolIkuti
                    username={kader.username}
                    awalMengikuti={false}
                    login
                    onFollowChange={(mengikuti) =>
                      setDiikuti((jumlah) => Math.max(0, jumlah + (mengikuti ? 1 : -1)))
                    }
                  />
                </div>
              ))}
              <Link
                href="/cari"
                className="inline-block font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 underline"
              >
                Cari kader lain
              </Link>
            </div>
          )}
        </li>

        <li className="border border-hitam-200 p-4">
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-500">
            {sudahBersuara ? "Selesai" : "Langkah 3"}
          </p>
          <h3 className="mt-2 font-serif font-bold text-hitam-900">Mulai percakapan</h3>
          <p className="mt-1 text-sm leading-6 text-hitam-600">
            Bagikan pandangan atau pengalaman singkat; tidak harus menulis artikel.
          </p>
          {!sudahBersuara && (
            <Link
              href="/dasbor/feed#buat-suara"
              className="mt-3 inline-block font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 underline"
            >
              Tulis suara pertama
            </Link>
          )}
        </li>
      </ol>
    </section>
  );
}
