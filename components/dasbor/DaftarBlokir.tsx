"use client";

import { useState } from "react";
import { TombolBlokir } from "@/components/publik/TombolBlokir";

type KaderDiblokir = {
  id: string;
  username: string;
  namaLengkap: string;
  daerahAsal: string | null;
  statusAkun: string;
};

export function DaftarBlokir({ awal }: { awal: KaderDiblokir[] }) {
  const [daftar, setDaftar] = useState(awal);

  return (
    <section className="mt-6 border-2 border-hitam-900 bg-white p-5">
      <h2 className="font-serif text-xl font-extrabold text-hitam-900">Akun yang diblokir</h2>
      <p className="mt-1 text-sm leading-6 text-hitam-500">
        Blokir menyembunyikan suara di jaringan kader dan menghentikan follow serta pesan baru dua arah. Riwayat pesan lama tetap tersimpan.
      </p>
      {daftar.length === 0 ? (
        <p className="mt-4 border border-dashed border-hitam-300 p-4 text-sm text-hitam-500">
          Belum ada akun yang diblokir.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-hitam-200">
          {daftar.map((kader) => (
            <li key={kader.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold text-hitam-900">{kader.namaLengkap}</p>
                <p className="font-mono text-[10px] uppercase tracking-widest text-hitam-500">
                  @{kader.username}{kader.daerahAsal ? ` · ${kader.daerahAsal}` : ""}
                  {kader.statusAkun !== "AKTIF" ? " · Akun tidak aktif" : ""}
                </p>
              </div>
              <TombolBlokir
                username={kader.username}
                namaLengkap={kader.namaLengkap}
                diblokirAwal
                onChange={(diblokir) => {
                  if (!diblokir) {
                    setDaftar((lama) => lama.filter((item) => item.id !== kader.id));
                  }
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
