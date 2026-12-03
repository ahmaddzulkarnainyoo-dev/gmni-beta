"use client";

import { useState } from "react";

export function PreferensiDigestKomunitas({ aktif }: { aktif: boolean }) {
  const [nilai, setNilai] = useState(aktif);
  const [memuat, setMemuat] = useState(false);
  const [eror, setEror] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function toggle() {
    if (memuat) return;
    const baru = !nilai;
    setNilai(baru);
    setMemuat(true);
    setEror(null);
    setInfo(null);
    try {
      const response = await fetch("/api/me/pengaturan", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ terimaDigestKomunitas: baru }),
      });
      const data = (await response.json()) as { error?: string; ok?: boolean };
      if (!response.ok || !data.ok) {
        setNilai(!baru);
        setEror(data.error ?? "Gagal menyimpan preferensi digest.");
        return;
      }
      setInfo(baru ? "Digest mingguan komunitas diaktifkan." : "Digest mingguan komunitas dinonaktifkan.");
    } catch {
      setNilai(!baru);
      setEror("Tidak dapat menghubungi server.");
    } finally {
      setMemuat(false);
    }
  }

  return (
    <section className="mt-6 border-2 border-hitam-900 bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-serif text-lg font-bold text-hitam-900">Digest Komunitas</h2>
          <p className="mt-1 text-sm leading-relaxed text-hitam-500">
            Satu ringkasan in-app setiap Senin pukul 16.00 WIB hanya dikirim jika ada acara dalam
            7 hari ke depan atau pengumuman baru di ruang yang Anda ikuti. Tidak dikirim lewat email.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-label="Terima digest komunitas mingguan"
          aria-checked={nilai}
          onClick={toggle}
          disabled={memuat}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
            nilai ? "bg-gmnimerah-500" : "bg-hitam-300"
          }`}
        >
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${nilai ? "left-6" : "left-1"}`} />
        </button>
      </div>
      <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-600">
        {nilai ? "Digest aktif" : "Digest nonaktif"}
      </p>
      {info && <p role="status" className="mt-3 border border-hitam-300 bg-kertas-100 px-3 py-2 text-sm font-semibold text-hitam-800">{info}</p>}
      {eror && <p role="alert" className="mt-3 border-2 border-gmnimerah-500 bg-gmnimerah-50 px-3 py-2 text-sm font-semibold text-gmnimerah-700">{eror}</p>}
    </section>
  );
}
