"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { FormKirimPesan } from "./FormKirimPesan";
import {
  dekripsiPesan,
  simpanPesanCache,
  ambilPesanCache,
  hapusPesanCache,
} from "@/lib/e2ee-klien";

type PesanItem = {
  id: string;
  isi: string;
  status: "TERKIRIM" | "DIBACA" | "DIHAPUS" | "GAGAL";
  tanggal: string;
  disappearAt?: string | null;
  pengirimId: string;
  pengirim: { id: string; namaLengkap: string; username: string };
  nonce?: string | null;
  algoritma?: "NONE" | "AES_GCM";
  versiKunci?: number;
  diubahAt?: string | null;
};

type LawanBicara = {
  id: string;
  namaLengkap: string;
  username: string;
  fotoProfil: string | null;
  statusAkun: string;
} | null;

function fmtJam(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });
}

/**
 * Panel kanan: header penerima + bubble chat + resi dibaca + input.
 * onKembali dipakai di mobile untuk kembali ke daftar.
 */
export function JendelaChat({
  percakapanId,
  lawan,
  diblokir = false,
  pesan: pesanMentah,
  userId,
  memuat,
  eror,
  onTerkirim,
  onKembali,
  kunciVersiMap,
  kunciAes,
  modeBurner = false,
  burnerTtlAt,
}: {
  percakapanId: string | null;
  lawan: LawanBicara;
  diblokir?: boolean;
  pesan: PesanItem[];
  userId: string;
  memuat: boolean;
  /** Pesan kegagalan memuat riwayat (null/undefined = tidak ada error). */
  eror?: string | null;
  onTerkirim: (p: PesanItem) => void | Promise<void>;
  onKembali: () => void;
  /** Map versi kunci -> CryptoKey AES untuk dekripsi multi-versi (forward secrecy). */
  kunciVersiMap?: Map<number, CryptoKey> | null;
  /** Kunci simetri AES-GCM terbaru untuk enkripsi pesan baru (E2EE). */
  kunciAes?: CryptoKey | null;
  modeBurner?: boolean;
  burnerTtlAt?: string | null;
}) {
  const bawahRef = useRef<HTMLDivElement>(null);
  const [pesan, setPesan] = useState<PesanItem[]>(pesanMentah);

  // Muat dari cache lokal jika ada (offline-first).
  useEffect(() => {
    if (!percakapanId || modeBurner) return;
    void (async () => {
      const cache = await ambilPesanCache(percakapanId);
      if (cache.length > 0) {
        setPesan(
          cache.map((pesan) => ({
            ...pesan,
            status: "TERKIRIM",
            pengirim: {
              id: pesan.pengirimId,
              namaLengkap: "",
              username: "",
            },
          })),
        );
      }
    })().catch((error: unknown) => {
      console.error("[pesan] Gagal memuat cache lokal:", error);
    });
  }, [percakapanId, modeBurner]);

  useEffect(() => {
    if (percakapanId && modeBurner) {
      void hapusPesanCache(percakapanId).catch((error: unknown) => {
        console.error("[pesan] Gagal membersihkan cache Burner:", error);
      });
    }
  }, [percakapanId, modeBurner]);

  // Dekripsi pesan E2EE dengan semua versi kunci yang tersedia (forward secrecy).
  const dekripsiSemua = useCallback(async (): Promise<PesanItem[]> => {
    if (
      !kunciVersiMap ||
      kunciVersiMap.size === 0 ||
      pesanMentah.length === 0
    ) {
      return pesanMentah;
    }
    const hasil: PesanItem[] = [];
    for (const p of pesanMentah) {
      if (
        p.algoritma === "AES_GCM" &&
        p.nonce &&
        p.status !== "DIHAPUS" &&
        p.versiKunci !== undefined
      ) {
        const kunci = kunciVersiMap.get(p.versiKunci);
        if (kunci) {
          try {
            const isiDekrip = await dekripsiPesan(p.isi, p.nonce, kunci);
            hasil.push({ ...p, isi: isiDekrip });
            // Simpan ke cache lokal untuk offline.
            if (percakapanId && !modeBurner && !p.disappearAt) {
              void simpanPesanCache(percakapanId, {
              id: p.id,
              isi: isiDekrip,
              tanggal: p.tanggal,
              pengirimId: p.pengirimId,
              }).catch((error: unknown) => {
                console.error("[pesan] Gagal menyimpan cache lokal:", error);
              });
            }
          } catch {
            hasil.push({ ...p, isi: "[Pesan tidak dapat dibuka]" });
          }
        } else {
          hasil.push({ ...p, isi: "[Kunci versi tidak tersedia]" });
        }
      } else {
        hasil.push(p);
      }
    }
    return hasil;
  }, [pesanMentah, kunciVersiMap, percakapanId, modeBurner]);

  useEffect(() => {
    let aktif = true;
    void dekripsiSemua().then((hasil) => {
      if (aktif) setPesan(hasil);
    });
    return () => {
      aktif = false;
    };
  }, [dekripsiSemua]);

  useEffect(() => {
    bawahRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [pesan.length, percakapanId]);

  if (!percakapanId) {
    return (
      <div className="flex min-h-[420px] flex-1 flex-col items-center justify-center rounded-2xl border border-hitam-200 bg-white p-8 text-center md:min-h-0">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-gmnimerah-50 text-gmnimerah-600">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-8 w-8" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M7 8h10M7 12h6m-8 8 3.5-3H18a3 3 0 0 0 3-3V6a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3v11a3 3 0 0 0 2 2.83V20Z" /></svg>
        </span>
        <p className="mt-4 font-serif text-xl font-bold text-hitam-900">Mulai percakapan</p>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-hitam-500">
          Pilih seseorang dari daftar atau cari nama kader untuk membuka obrolan pribadi.
        </p>
      </div>
    );
  }

  return (
    <section className="flex min-h-[420px] flex-1 flex-col overflow-hidden rounded-2xl border border-hitam-200 bg-white shadow-sm md:min-h-0">
      <header className="flex items-center gap-3 border-b border-hitam-100 bg-white px-4 py-3">
        <button
          type="button"
          onClick={onKembali}
          aria-label="Kembali ke daftar percakapan"
          className="rounded-lg border border-hitam-200 px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-900 md:hidden"
        >
          &larr;
        </button>
        <div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-hitam-100 font-serif text-lg font-extrabold text-hitam-700">
          {lawan?.fotoProfil ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={lawan.fotoProfil}
              alt={`Foto ${lawan.namaLengkap}`}
              className="h-full w-full object-cover"
            />
          ) : (
            (lawan?.namaLengkap ?? "?").slice(0, 1).toUpperCase()
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-serif text-base font-bold text-hitam-900">
            {lawan?.namaLengkap ?? "Kader"}
          </p>
          {lawan && (
            <Link
              href={`/profil/${lawan.username}`}
              className="font-mono text-[11px] uppercase tracking-widest text-gmnimerah-600 hover:text-gmnimerah-700"
            >
              @{lawan.username} &middot; Lihat profil
            </Link>
          )}
        </div>
      </header>

      {diblokir && (
        <p role="status" className="border-b-2 border-gmnimerah-500 bg-gmnimerah-50 px-3 py-2 text-sm font-semibold text-gmnimerah-700">
          Pesan baru dinonaktifkan karena interaksi dibatasi oleh pengaturan blokir. Riwayat lama tetap dapat dibaca.
        </p>
      )}
      {modeBurner && (
        <p role="status" className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
          Burner aktif{burnerTtlAt ? ` · kedaluwarsa ${new Date(burnerTtlAt).toLocaleString("id-ID")}` : ""}: room terkunci saat kedaluwarsa; penghapusan permanen dari server dapat tertunda hingga sekitar 25 jam. Perangkat lain atau tangkapan layar dapat tetap menyimpan salinan.
        </p>
      )}
      <div className="flex min-h-[280px] flex-1 flex-col gap-3 overflow-y-auto bg-kertas-50 p-4 md:min-h-0">
        {eror ? (
          <p
            role="alert"
            className="border-2 border-gmnimerah-500 bg-gmnimerah-50 px-3 py-2 text-sm font-semibold text-gmnimerah-700"
          >
            {eror}
          </p>
        ) : memuat ? (
          <p className="py-8 text-center text-sm text-hitam-400">
            Memuat riwayat...
          </p>
        ) : pesan.length === 0 ? (
          <p className="py-8 text-center text-sm text-hitam-400">
            Belum ada pesan. Sapa kader ini dengan santun.
          </p>
        ) : (
          pesan.map((p) => {
            const milikku = p.pengirimId === userId;
            return (
              <div
                key={p.id}
                className={`flex ${milikku ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[75%] border-2 px-3 py-2 ${
                    milikku
                      ? "border-gmnimerah-500 bg-gmnimerah-500 text-white"
                      : "border-hitam-100 bg-white text-hitam-900 shadow-sm"
                  }`}
                  style={{ borderRadius: milikku ? "1rem 1rem 0.25rem 1rem" : "1rem 1rem 1rem 0.25rem" }}
                >
                  <p className="whitespace-pre-line text-sm leading-relaxed">
                    {p.isi}
                  </p>
                  <p
                    className={`mt-1 text-right font-mono text-[10px] uppercase tracking-widest ${
                      milikku ? "text-white/60" : "text-hitam-400"
                    }`}
                  >
                    {fmtJam(p.tanggal)}
                    {milikku && (
                      <span className="ml-1">
                        {p.status === "GAGAL" ? "- Gagal dikirim" : p.status === "DIBACA" ? "- Dibaca" : "- Terkirim"}
                      </span>
                    )}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bawahRef} />
      </div>

      {/* key=percakapanId: reset isi/eror via remount saat ganti room. */}
      <FormKirimPesan
        key={percakapanId ?? "tanpa-room"}
        percakapanId={percakapanId}
        userId={userId}
        onTerkirim={onTerkirim}
        nonaktif={diblokir}
        modeTemp={percakapanId === "baru"}
        kunciAes={kunciAes}
      />
    </section>
  );
}
