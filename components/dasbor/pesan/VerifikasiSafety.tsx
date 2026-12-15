"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { safetyNumber } from "@/lib/enkripsi";

/** Verifikasi Safety Number lawan bicara (anti-MITM).
 *
 * Setiap kader punya safety number yang unik (sidik jari kunci publik RSA).
 * Sebelum membicarakan hal sensitif, kedua pihak harus memastikan safety
 * number lawan cocok dengan yang ditampilkan di aplikasi lawan.
 *
 * Status verifikasi disimpan di localStorage per pasangan (userId + lawanId).
 */
const EVENT_VERIFIKASI = "safety-verification-change";

function ambilStatusVerifikasi(kunci: string): string {
  return window.localStorage.getItem(kunci) ?? "";
}

export function VerifikasiSafety({
  lawanId,
  lawanNama,
  lawanKunciPublikB64,
}: {
  lawanId: string;
  lawanNama: string;
  lawanKunciPublikB64?: string;
}) {
  const [safety, setSafety] = useState<string>("");
  const [memuat, setMemuat] = useState(false);
  const [eror, setEror] = useState<string | null>(null);

  const kunciVerifikasi = `safety_${lawanId}`;
  const nilaiTerverifikasi = useSyncExternalStore(
    (beriTahu) => {
      window.addEventListener("storage", beriTahu);
      window.addEventListener(EVENT_VERIFIKASI, beriTahu);
      return () => {
        window.removeEventListener("storage", beriTahu);
        window.removeEventListener(EVENT_VERIFIKASI, beriTahu);
      };
    },
    () => ambilStatusVerifikasi(kunciVerifikasi),
    () => "",
  );
  const terverifikasi = Boolean(safety && safety === nilaiTerverifikasi);

  useEffect(() => {
    // Hitung safety number dari kunci publik lawan (jika tersedia).
    if (lawanKunciPublikB64) {
      void (async () => {
        try {
          setMemuat(true);
          const sidik = await safetyNumber(lawanKunciPublikB64);
          setSafety(sidik);
        } catch {
          setEror("Gagal menghitung safety number.");
        } finally {
          setMemuat(false);
        }
      })();
    } else {
      setSafety("");
    }
  }, [lawanId, lawanKunciPublikB64, kunciVerifikasi]);

  const verifikasi = () => {
    localStorage.setItem(kunciVerifikasi, safety);
    window.dispatchEvent(new Event(EVENT_VERIFIKASI));
  };

  const reset = () => {
    localStorage.removeItem(kunciVerifikasi);
    window.dispatchEvent(new Event(EVENT_VERIFIKASI));
  };

  const belumKunci = !lawanKunciPublikB64;

  return (
    <section
      className={`border-2 rounded-lg p-4 mt-4 ${
        terverifikasi
          ? "border-hitam-900 bg-hitam-50"
          : "border-gmnimerah-500 bg-gmnimerah-50"
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="shrink-0 font-mono text-[11px] font-bold uppercase tracking-widest">
          {terverifikasi ? "✓ TERVERIFIKASI" : "⚠ BELUM TERVERIFIKASI"}
        </span>
        <div className="flex-1">
          <p className="text-sm font-bold text-hitam-900">
            Verifikasi Keamanan: {lawanNama}
          </p>
          {belumKunci ? (
            <p className="text-xs text-hitam-500 mt-1">
              Kader ini belum mengaktifkan enkripsi E2EE. Ajak mereka generate
              kunci publik di halaman pesan.
            </p>
          ) : terverifikasi ? (
            <p className="text-xs text-hitam-700 mt-1">
              Safety number telah diverifikasi. Obrolan ini terlindungi dari
              penyerang yang menyamar (MITM).
            </p>
          ) : (
            <>
              <p className="text-xs text-hitam-700 mt-1">
                Bandingkan kode di bawah dengan yang ditampilkan di aplikasi
                {lawanNama}. Jika cocok, klik &quot;Saya sudah memverifikasi&quot;.
              </p>
              <p className="font-mono text-xs font-bold text-hitam-900 break-all mt-1">
                {safety || (memuat ? "Menghitung..." : "—")}
              </p>
              <div className="mt-2 flex gap-2">
                <button
                  onClick={verifikasi}
                  disabled={!safety || memuat}
                  className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest bg-hitam-900 text-white rounded disabled:opacity-50"
                >
                  Saya sudah memverifikasi
                </button>
                <button
                  onClick={reset}
                  className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest bg-white border-2 border-hitam-900 text-hitam-900 rounded"
                >
                  Reset
                </button>
              </div>
            </>
          )}
          {!terverifikasi && !belumKunci && eror && (
            <p className="text-xs text-gmnimerah-700 mt-1">{eror}</p>
          )}
        </div>
      </div>
    </section>
  );
}
