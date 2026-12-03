"use client";

import { useState } from "react";

type Pengumuman = {
  id: string;
  judul: string;
  isi: string;
  tautanUrl: string | null;
  aktif: boolean;
} | null;

export function PengumumanKomunitas({
  ruangId,
  ruangAktif,
  dapatKelola,
  awal,
}: {
  ruangId: string;
  ruangAktif: boolean;
  dapatKelola: boolean;
  awal: Pengumuman;
}) {
  const [pengumuman, setPengumuman] = useState(awal);
  const [mengedit, setMengedit] = useState(false);
  const [judul, setJudul] = useState(awal?.judul ?? "");
  const [isi, setIsi] = useState(awal?.isi ?? "");
  const [tautanUrl, setTautanUrl] = useState(awal?.tautanUrl ?? "");
  const [memuat, setMemuat] = useState(false);
  const [eror, setEror] = useState<string | null>(null);

  function mulaiEdit() {
    setJudul(pengumuman?.judul ?? "");
    setIsi(pengumuman?.isi ?? "");
    setTautanUrl(pengumuman?.tautanUrl ?? "");
    setEror(null);
    setMengedit(true);
  }

  async function simpan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMemuat(true);
    setEror(null);
    try {
      const response = await fetch(`/api/komunitas/${ruangId}/pengumuman`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ judul, isi, tautanUrl }),
      });
      const data = (await response.json()) as { error?: string; ok?: boolean };
      if (!response.ok || !data.ok) {
        setEror(data.error ?? "Gagal menyimpan pengumuman.");
        return;
      }
      window.location.reload();
    } catch {
      setEror("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setMemuat(false);
    }
  }

  async function lepasSematan() {
    if (!confirm("Lepas pengumuman ini dari bagian atas ruang?")) return;
    setMemuat(true);
    setEror(null);
    try {
      const response = await fetch(`/api/komunitas/${ruangId}/pengumuman`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string; ok?: boolean };
      if (!response.ok || !data.ok) {
        setEror(data.error ?? "Gagal melepas pengumuman.");
        return;
      }
      setPengumuman(pengumuman ? { ...pengumuman, aktif: false } : null);
      setMengedit(false);
    } catch {
      setEror("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setMemuat(false);
    }
  }

  if (!pengumuman?.aktif && !dapatKelola) return null;

  return (
    <section
      aria-labelledby="judul-pengumuman-ruang"
      className="mb-6 border-l-4 border-gmnimerah-600 bg-kertas-100 p-4 shadow-[3px_3px_0_#141414]"
    >
      {eror && <p role="alert" className="mb-3 text-sm font-semibold text-gmnimerah-700">{eror}</p>}
      {pengumuman?.aktif && !mengedit && (
        <>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700">
            Pengumuman sematan
          </p>
          <h2 id="judul-pengumuman-ruang" className="mt-1 font-serif text-xl font-bold text-hitam-900">
            {pengumuman.judul}
          </h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-hitam-700">{pengumuman.isi}</p>
          {pengumuman.tautanUrl && (
            <a
              href={pengumuman.tautanUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-block break-all text-sm font-semibold text-gmnimerah-700 underline underline-offset-2"
            >
              Buka tautan sumber
            </a>
          )}
        </>
      )}

      {dapatKelola && !mengedit && (
        <div className={`flex flex-wrap gap-2 ${pengumuman?.aktif ? "mt-4 border-t border-hitam-200 pt-3" : ""}`}>
          <button
            type="button"
            onClick={mulaiEdit}
            className="min-h-9 border border-hitam-900 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-900 hover:bg-white"
          >
            {pengumuman?.aktif ? "Ubah pengumuman" : pengumuman ? "Sematkan kembali" : "Tulis pengumuman"}
          </button>
          {pengumuman?.aktif && (
            <button
              type="button"
              onClick={() => void lepasSematan()}
              disabled={memuat}
              className="min-h-9 border border-gmnimerah-600 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 disabled:opacity-50"
            >
              Lepas sematan
            </button>
          )}
        </div>
      )}

      {dapatKelola && mengedit && (
        <form onSubmit={simpan} className="space-y-3">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700">
              {pengumuman ? "Ubah pengumuman sematan" : "Pengumuman sematan"}
            </p>
            <h2 id="judul-pengumuman-ruang" className="mt-1 font-serif text-lg font-bold text-hitam-900">
              Informasi penting untuk anggota
            </h2>
          </div>
          <label className="block text-xs font-bold text-hitam-700">
            Judul
            <input
              required
              minLength={4}
              maxLength={100}
              value={judul}
              onChange={(event) => setJudul(event.target.value)}
              className="mt-1 min-h-11 w-full border-2 border-hitam-900 bg-white px-3 text-sm font-normal"
            />
          </label>
          <label className="block text-xs font-bold text-hitam-700">
            Isi pengumuman
            <textarea
              required
              minLength={20}
              maxLength={2000}
              rows={4}
              value={isi}
              onChange={(event) => setIsi(event.target.value)}
              className="mt-1 w-full border-2 border-hitam-900 bg-white px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="block text-xs font-bold text-hitam-700">
            Tautan HTTP(S) (opsional)
            <input
              type="url"
              maxLength={500}
              value={tautanUrl}
              onChange={(event) => setTautanUrl(event.target.value)}
              className="mt-1 min-h-11 w-full border-2 border-hitam-900 bg-white px-3 text-sm font-normal"
              placeholder="https://..."
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={memuat || !ruangAktif}
              className="min-h-10 bg-gmnimerah-600 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-white disabled:opacity-50"
            >
              {memuat ? "Menyimpan…" : "Sematkan pengumuman"}
            </button>
            <button
              type="button"
              onClick={() => setMengedit(false)}
              className="min-h-10 border border-hitam-300 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-700"
            >
              Batal
            </button>
          </div>
          {!ruangAktif && <p className="text-xs text-hitam-500">Ruang ditutup; pengumuman tidak dapat diubah.</p>}
        </form>
      )}
    </section>
  );
}
