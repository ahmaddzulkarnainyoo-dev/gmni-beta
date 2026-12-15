"use client";

import { useEffect, useRef, useState } from "react";

type KaderItem = {
  id: string;
  namaLengkap: string;
  username: string;
  fotoProfil: string | null;
};

type RoomItem = {
  id: string;
  pesanTerakhirAt: string | null;
  lawan: {
    id: string;
    namaLengkap: string;
    username: string;
    fotoProfil: string | null;
    statusAkun: string;
  } | null;
  pesanTerakhir: {
    isi: string;
    tanggal: string;
    pengirimId: string;
    algoritma?: "NONE" | "AES_GCM";
  } | null;
  belumDibaca: number;
};

function potong(teks: string, batas = 60): string {
  const t = teks.replace(/\s+/g, " ").trim();
  return t.length > batas ? `${t.slice(0, batas)}...` : t;
}

/** Panel kiri: daftar percakapan + pencarian kader baru (blueprint 8.5). */
export function DaftarPercakapan({
  room,
  aktifId,
  userId,
  onPilih,
  onMulaiBaru,
  tersembunyiMobile,
  eror,
  memuat = false,
  onCobaLagi,
}: {
  room: RoomItem[];
  aktifId: string | null;
  userId: string;
  onPilih: (id: string) => void;
  onMulaiBaru: (kader: KaderItem) => void;
  tersembunyiMobile: boolean;
  /** Pesan kegagalan koneksi layanan pesan (null = tidak ada error). */
  eror?: string | null;
  /** Pemuatan daftar pertama saat prefetch server belum tersedia. */
  memuat?: boolean;
  onCobaLagi?: () => void;
}) {
  const [cari, setCari] = useState("");
  const [filterAktif, setFilterAktif] = useState<"semua" | "belum-dibaca">("semua");
  const [hasil, setHasil] = useState<KaderItem[]>([]);
  const [mencari, setMencari] = useState(false);
  const inputCariRef = useRef<HTMLInputElement>(null);
  const q = cari.trim().toLocaleLowerCase("id-ID");
  const roomDitampilkan = room.filter((r) => {
    if (filterAktif === "belum-dibaca" && r.belumDibaca === 0) return false;
    return !q || `${r.lawan?.namaLengkap ?? ""} ${r.lawan?.username ?? ""}`
      .toLocaleLowerCase("id-ID")
      .includes(q);
  });

  useEffect(() => {
    const q = cari.trim();
    if (q.length < 2) {
      // Debounce juga untuk reset, hindari setState sinkron di body effect.
      const t = setTimeout(() => setHasil([]), 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(async () => {
      setMencari(true);
      try {
        const res = await fetch(
          `/api/pesan/cari?q=${encodeURIComponent(q)}`,
        );
        const data = (await res.json()) as { kader?: KaderItem[] };
        setHasil(res.ok ? (data.kader ?? []) : []);
      } catch {
        setHasil([]);
      } finally {
        setMencari(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [cari]);

  return (
    <aside
      aria-label="Daftar pesan"
      className={`flex w-full flex-col overflow-hidden rounded-2xl border border-hitam-200 bg-white shadow-sm md:h-full md:w-[21rem] md:shrink-0 ${
        tersembunyiMobile ? "hidden md:flex" : "flex"
      }`}
    >
      <div className="border-b border-hitam-100 p-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-extrabold text-hitam-900">Pesan</h2>
            <p className="mt-0.5 text-xs text-hitam-500">Percakapan pribadi antar kader</p>
          </div>
          <button type="button" onClick={() => inputCariRef.current?.focus()} aria-label="Tulis pesan baru" className="grid h-10 w-10 place-items-center rounded-full bg-gmnimerah-50 text-gmnimerah-700 transition hover:bg-gmnimerah-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gmnimerah-500">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" /></svg>
          </button>
        </div>
        <label className="block">
          <span className="sr-only">
            Cari percakapan atau kader
          </span>
          <input
            ref={inputCariRef}
            type="search"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari orang atau mulai pesan"
            className="w-full rounded-xl border border-hitam-200 bg-kertas-50 px-4 py-3 font-sans text-sm text-hitam-900 outline-none transition focus:border-gmnimerah-500 focus:bg-white focus:ring-2 focus:ring-gmnimerah-100 placeholder:text-hitam-400"
          />
        </label>
        {cari.trim().length >= 2 && (
          <ul className="mt-2 max-h-44 divide-y divide-hitam-100 overflow-y-auto border-2 border-hitam-900">
            {mencari ? (
              <li className="px-3 py-2 text-sm text-hitam-400">Mencari...</li>
            ) : hasil.length === 0 ? (
              <li className="px-3 py-2 text-sm text-hitam-400">
                Tidak ada kader yang cocok (atau profilnya tersembunyi).
              </li>
            ) : (
              hasil.map((k) => (
                <li key={k.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onMulaiBaru(k);
                      setCari("");
                      setHasil([]);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-kertas-100"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center border border-hitam-900 bg-hitam-900 font-serif text-sm font-bold text-white/80">
                      {k.namaLengkap.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-hitam-900">
                        {k.namaLengkap}
                      </span>
                      <span className="block truncate font-mono text-[11px] uppercase tracking-widest text-hitam-400">
                        @{k.username}
                      </span>
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>

      <div className="flex gap-2 px-4 py-3" role="group" aria-label="Filter percakapan">
        {([
          ["semua", "Semua"],
          ["belum-dibaca", "Belum dibaca"],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={filterAktif === id}
            onClick={() => setFilterAktif(id)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${filterAktif === id ? "bg-hitam-900 text-white" : "bg-kertas-100 text-hitam-600 hover:bg-hitam-100"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {eror && (
        <div className="border-b-2 border-gmnimerah-500 bg-gmnimerah-50 px-3 py-2">
          <p role="alert" className="text-xs font-semibold text-gmnimerah-700">
            {eror}
          </p>
          {onCobaLagi && (
            <button
              type="button"
              onClick={onCobaLagi}
              className="mt-2 border border-hitam-900 bg-white px-2 py-1 text-xs font-bold text-hitam-900 hover:bg-hitam-900 hover:text-white"
            >
              Coba lagi
            </button>
          )}
        </div>
      )}

      <ul className="min-h-0 flex-1 divide-y divide-hitam-100 overflow-y-auto">
        {memuat ? (
          <li className="p-5 text-center text-sm text-hitam-400" role="status">
            Memuat percakapan...
          </li>
        ) : roomDitampilkan.length === 0 ? (
          <li className="p-5 text-center text-sm text-hitam-400">
            {filterAktif === "belum-dibaca" && room.length > 0
              ? "Tidak ada pesan yang belum dibaca."
              : "Belum ada percakapan. Cari nama kader untuk mulai mengobrol."}
          </li>
        ) : (
          roomDitampilkan.map((r) => {
            const aktif = r.id === aktifId;
            return (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => onPilih(r.id)}
                  className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors ${
                    aktif
                      ? "bg-gmnimerah-50"
                      : "bg-white hover:bg-kertas-50"
                  }`}
                >
                  <span className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-hitam-100 font-serif text-lg font-extrabold text-hitam-600 ring-1 ring-black/5">
                    {r.lawan?.fotoProfil ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={r.lawan.fotoProfil}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      (r.lawan?.namaLengkap ?? "?").slice(0, 1).toUpperCase()
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className={`truncate text-sm font-bold ${
                          aktif ? "text-gmnimered-700" : "text-hitam-900"
                        }`}
                      >
                        {r.lawan?.namaLengkap ?? "Kader"}
                      </span>
                      {r.belumDibaca > 0 && (
                        <span className="shrink-0 bg-gmnimerah-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                          {r.belumDibaca}
                        </span>
                      )}
                    </span>
                    <span
                      className={`mt-0.5 block truncate text-xs ${
                          aktif ? "text-hitam-600" : "text-hitam-500"
                      }`}
                    >
                      {r.pesanTerakhir
                        ? r.pesanTerakhir.algoritma === "AES_GCM"
                          ? `${r.pesanTerakhir.pengirimId === userId ? "Anda: " : ""}[Pesan tersandi]`
                          : `${r.pesanTerakhir.pengirimId === userId ? "Anda: " : ""}${potong(r.pesanTerakhir.isi)}`
                        : "Belum ada pesan"}
                    </span>
                  </span>
                </button>
              </li>
            );
          })
        )}
      </ul>
    </aside>
  );
}
