"use client";

import { useCallback, useRef, useState } from "react";
import { BATAS_ISI_PESAN } from "@/lib/dm";
import { hitungDisappearAt } from "@/lib/e2ee-klien";
type PengirimRingkas = { id: string; namaLengkap: string; username: string };
type PesanItem = {
  id: string;
  isi: string;
  status: "TERKIRIM" | "DIBACA" | "DIHAPUS";
  tanggal: string;
  pengirimId: string;
  pengirim: PengirimRingkas;
  nonce?: string | null;
  algoritma?: "NONE" | "AES_GCM";
  diubahAt?: string | null;
};

/** Form kirim pesan: textarea + counter + Enter-kirim (blueprint 8.5).
 * Jika `kunciAes` disediakan, pesan dienkripsi AES-GCM di browser sebelum
 * dikirim ke server (E2EE Fase 1). */
export function FormKirimPesan({
  percakapanId,
  userId,
  onTerkirim,
  nonaktif,
  modeTemp = false,
  kunciAes,
}: {
  percakapanId: string | null;
  userId: string;
  onTerkirim: (p: PesanItem) => void;
  nonaktif?: boolean;
  /**
   * Mode room sementara ("baru:"): komponen TIDAK mem-fetch /api/pesan sendiri
   * (mencegah double-POST 404 "Percakapan tidak ditemukan"); pemanggil
   * (MulaiPercakapanBaru) yang mem-POST { penerimaId, isi } via onTerkirim.
   */
  modeTemp?: boolean;
  /** Kunci simetri AES-GCM untuk E2EE (opsional; bila ada, pesan dienkripsi). */
  kunciAes?: CryptoKey | null;
}) {
  const [isi, setIsi] = useState("");
  const [memuat, setMemuat] = useState(false);
  const [eror, setEror] = useState<string | null>(null);
  const [disappearMenit, setDisappearMenit] = useState(0);
  const optimisId = useRef(0);

  const kirim = useCallback(async () => {
    const teks = isi.trim();
    if (!teks || memuat || !percakapanId || nonaktif) return;
    if (teks.length > BATAS_ISI_PESAN) {
      setEror(`Pesan maksimal ${BATAS_ISI_PESAN} karakter.`);
      return;
    }
    setMemuat(true);
    setEror(null);
    // Optimistic append agar terasa real-time.
    const tempId = `optimis-${optimisId.current++}`;
    const temp: PesanItem = {
      id: tempId,
      isi: teks,
      status: "TERKIRIM",
      tanggal: new Date().toISOString(),
      pengirimId: userId,
      pengirim: { id: userId, namaLengkap: "Anda", username: "" },
    };
    onTerkirim(temp);
    setIsi("");
    // Mode room sementara: POST dilakukan pemanggil (bukan di sini).
    if (modeTemp) {
      setMemuat(false);
      return;
    }
    try {
      let body: Record<string, unknown> = { percakapanId };
      if (disappearMenit > 0) {
        body.disappearAt = hitungDisappearAt(disappearMenit);
      }
      if (kunciAes) {
        // E2EE: enkripsi di browser sebelum kirim.
        const { ciphertextB64, nonceB64 } = await (
          await import("@/lib/e2ee-klien")
        ).enkripsiPesan(teks, kunciAes);
        body = {
          percakapanId,
          enkripsiCiphertext: ciphertextB64,
          enkripsiNonce: nonceB64,
          enkripsiAlgoritma: "AES_GCM",
        };
      } else {
        body.isi = teks;
      }
      const res = await fetch("/api/pesan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        error?: string;
        ok?: boolean;
        pesan?: PesanItem;
      };
      if (!res.ok || !data.ok || !data.pesan) {
        setEror(data.error ?? "Gagal mengirim pesan.");
        return;
      }
      // Ganti bubble optimis dengan data server (id asli).
      onTerkirim({ ...data.pesan, id: `${data.pesan.id}|ganti:${tempId}` });
    } catch {
      setEror("Tidak dapat menghubungi server.");
    } finally {
      setMemuat(false);
    }
  }, [isi, memuat, percakapanId, nonaktif, modeTemp, disappearMenit, kunciAes, userId, onTerkirim]);

  return (
    <div className="border-t-2 border-hitam-900 bg-white p-3">
      {eror && (
        <p
          role="alert"
          className="mb-2 border-2 border-gmnimerah-500 bg-gmnimerah-50 px-3 py-2 text-sm font-semibold text-gmnimerah-700"
        >
          {eror}
        </p>
      )}
      <div className="flex items-end gap-2">
        <label className="flex-1">
          <span className="sr-only">Tulis pesan</span>
          <textarea
            rows={2}
            value={isi}
            maxLength={BATAS_ISI_PESAN}
            disabled={memuat || nonaktif || !percakapanId}
            onChange={(e) => setIsi(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void kirim();
              }
            }}
            placeholder={
              percakapanId
                ? "Tulis pesan... (Enter kirim, Shift+Enter baris baru)"
                : "Pilih percakapan dulu"
            }
            className="w-full resize-none border-2 border-hitam-900 bg-kertas-100 px-3 py-2 font-sans text-sm text-hitam-900 outline-none placeholder:text-hitam-400 focus:border-gmnimerah-500 disabled:opacity-50"
          />
        </label>
        <button
          type="button"
          onClick={kirim}
          disabled={memuat || nonaktif || !percakapanId || !isi.trim()}
          className="shrink-0 bg-gmnimerah-500 px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-gmnimerah-600 disabled:opacity-50"
        >
          {memuat ? "..." : "Kirim"}
        </button>
      </div>
      <p className="mt-1 text-right font-mono text-[10px] uppercase tracking-widest text-hitam-400">
        {isi.length}/{BATAS_ISI_PESAN}
      </p>
      {kunciAes && (
        <p className="mt-1 text-right font-mono text-[10px] uppercase tracking-widest text-gmnimerah-600">
          E2EE aktif
        </p>
      )}
      <div className="mt-2 flex items-center gap-2">
        <label className="text-[10px] font-mono uppercase tracking-widest text-hitam-500 shrink-0">
          Hilang otomatis
        </label>
        <select
          value={disappearMenit}
          onChange={(e) => setDisappearMenit(Number(e.target.value))}
          disabled={memuat || nonaktif || !percakapanId}
          className="text-[10px] font-mono border border-hitam-900 bg-kertas-100 px-2 py-1 rounded text-hitam-900 disabled:opacity-50"
        >
          <option value={0}>Matikan</option>
          <option value={60}>1 jam</option>
          <option value={1440}>24 jam</option>
          <option value={10080}>7 minggu</option>
        </select>
        {disappearMenit > 0 && (
          <span className="text-[10px] font-mono text-gmnimerah-600">
            pesan akan menghapus dirinya
          </span>
        )}
      </div>
    </div>
  );
}
