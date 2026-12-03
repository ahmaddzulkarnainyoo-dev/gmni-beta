"use client";

import { useState } from "react";

type Acara = {
  id: string;
  judul: string;
  deskripsi: string;
  lokasi: string | null;
  mulaiAt: string;
  selesaiAt: string;
  status: "TERJADWAL" | "DIBATALKAN";
  jumlahRsvp: number;
  sudahRsvp: boolean;
};

function waktuWib(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

function jadikanIsoWib(nilai: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(nilai)) return null;
  const tanggal = new Date(`${nilai}:00+07:00`);
  return Number.isNaN(tanggal.getTime()) ? null : tanggal.toISOString();
}

export function AgendaKomunitas({
  ruangId,
  ruangAktif,
  dapatKelola,
  dapatRsvp,
  acara: awal,
}: {
  ruangId: string;
  ruangAktif: boolean;
  dapatKelola: boolean;
  dapatRsvp: boolean;
  acara: Acara[];
}) {
  const [acara, setAcara] = useState(awal);
  const [judul, setJudul] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [lokasi, setLokasi] = useState("");
  const [mulaiAt, setMulaiAt] = useState("");
  const [selesaiAt, setSelesaiAt] = useState("");
  const [memuat, setMemuat] = useState<string | null>(null);
  const [eror, setEror] = useState<string | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);

  async function buatAcara(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const mulai = jadikanIsoWib(mulaiAt);
    const selesai = jadikanIsoWib(selesaiAt);
    if (!mulai || !selesai || new Date(selesai) <= new Date(mulai)) {
      setEror("Pastikan waktu selesai sesudah waktu mulai. Waktu ditafsirkan sebagai WIB.");
      return;
    }

    setMemuat("buat");
    setEror(null);
    setPesan(null);
    try {
      const response = await fetch(`/api/komunitas/${ruangId}/acara`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ judul, deskripsi, lokasi, mulaiAt: mulai, selesaiAt: selesai }),
      });
      const data = (await response.json()) as { error?: string; ok?: boolean };
      if (!response.ok || !data.ok) {
        setEror(data.error ?? "Gagal membuat acara.");
        return;
      }
      setPesan("Acara berhasil dibuat.");
      window.location.reload();
    } catch {
      setEror("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setMemuat(null);
    }
  }

  async function ubahRsvp(item: Acara) {
    setMemuat(item.id);
    setEror(null);
    setPesan(null);
    try {
      const response = await fetch(
        `/api/komunitas/${ruangId}/acara/${item.id}/rsvp`,
        { method: item.sudahRsvp ? "DELETE" : "POST" },
      );
      const data = (await response.json()) as { error?: string; ok?: boolean };
      if (!response.ok || !data.ok) {
        setEror(data.error ?? "Gagal memperbarui RSVP.");
        return;
      }
      setAcara((items) =>
        items.map((current) =>
          current.id === item.id
            ? {
                ...current,
                sudahRsvp: !item.sudahRsvp,
                jumlahRsvp: Math.max(0, current.jumlahRsvp + (item.sudahRsvp ? -1 : 1)),
              }
            : current,
        ),
      );
    } catch {
      setEror("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setMemuat(null);
    }
  }

  async function batalkanAcara(item: Acara) {
    if (!confirm(`Batalkan acara "${item.judul}"? Peserta yang sudah RSVP akan melihat status pembatalan.`)) return;
    setMemuat(item.id);
    setEror(null);
    setPesan(null);
    try {
      const response = await fetch(`/api/komunitas/${ruangId}/acara/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aksi: "BATALKAN" }),
      });
      const data = (await response.json()) as { error?: string; ok?: boolean };
      if (!response.ok || !data.ok) {
        setEror(data.error ?? "Gagal membatalkan acara.");
        return;
      }
      setAcara((items) =>
        items.map((current) => current.id === item.id ? { ...current, status: "DIBATALKAN" } : current),
      );
      setPesan("Acara dibatalkan.");
    } catch {
      setEror("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setMemuat(null);
    }
  }

  return (
    <div className="space-y-6">
      {eror && <p role="alert" className="border-2 border-gmnimerah-500 bg-gmnimerah-50 px-3 py-2 text-sm font-semibold text-gmnimerah-700">{eror}</p>}
      {pesan && <p role="status" className="border border-hitam-300 bg-white px-3 py-2 text-sm font-semibold text-hitam-800">{pesan}</p>}

      {dapatKelola && ruangAktif && (
        <form onSubmit={buatAcara} className="space-y-3 border-2 border-hitam-900 bg-kertas-100 p-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-hitam-900">Buat acara</h2>
            <p className="mt-1 text-xs text-hitam-500">Acara hanya terlihat oleh anggota ruang. Waktu dicatat dalam WIB.</p>
          </div>
          <label className="block text-xs font-bold text-hitam-700">
            Nama acara
            <input required minLength={4} maxLength={100} value={judul} onChange={(event) => setJudul(event.target.value)} className="mt-1 min-h-11 w-full border-2 border-hitam-900 bg-white px-3 text-sm font-normal" />
          </label>
          <label className="block text-xs font-bold text-hitam-700">
            Tujuan dan agenda
            <textarea required minLength={20} maxLength={2000} rows={4} value={deskripsi} onChange={(event) => setDeskripsi(event.target.value)} className="mt-1 w-full border-2 border-hitam-900 bg-white px-3 py-2 text-sm font-normal" />
          </label>
          <label className="block text-xs font-bold text-hitam-700">
            Lokasi (opsional)
            <input maxLength={160} value={lokasi} onChange={(event) => setLokasi(event.target.value)} className="mt-1 min-h-11 w-full border-2 border-hitam-900 bg-white px-3 text-sm font-normal" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-bold text-hitam-700">
              Mulai (WIB)
              <input required type="datetime-local" value={mulaiAt} onChange={(event) => setMulaiAt(event.target.value)} className="mt-1 min-h-11 w-full border-2 border-hitam-900 bg-white px-2 text-sm font-normal" />
            </label>
            <label className="block text-xs font-bold text-hitam-700">
              Selesai (WIB)
              <input required type="datetime-local" value={selesaiAt} onChange={(event) => setSelesaiAt(event.target.value)} className="mt-1 min-h-11 w-full border-2 border-hitam-900 bg-white px-2 text-sm font-normal" />
            </label>
          </div>
          <button type="submit" disabled={memuat !== null} className="min-h-11 bg-gmnimerah-600 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-white hover:bg-gmnimerah-700 disabled:opacity-50">
            {memuat === "buat" ? "Menyimpan…" : "Terbitkan acara"}
          </button>
        </form>
      )}

      <section aria-labelledby="agenda-komunitas">
        <div className="mb-3 flex items-end justify-between gap-3 border-b border-hitam-300 pb-2">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-600">Agenda mendatang</p>
            <h2 id="agenda-komunitas" className="font-serif text-2xl font-bold text-hitam-900">Kegiatan ruang</h2>
          </div>
          <p className="text-right text-[10px] text-hitam-500">Nama peserta tidak ditampilkan</p>
        </div>
        {acara.length === 0 ? (
          <p className="border border-dashed border-hitam-300 bg-white p-5 text-sm text-hitam-500">
            Belum ada acara mendatang. Moderator dapat membuka agenda saat tujuan kegiatan sudah jelas.
          </p>
        ) : (
          <ul className="space-y-3">
            {acara.map((item) => (
              <li key={item.id} className={`border-2 border-hitam-900 bg-white p-4 ${item.status === "DIBATALKAN" ? "opacity-70" : ""}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-500">
                      {item.status === "DIBATALKAN" ? "Acara dibatalkan" : waktuWib(item.mulaiAt)}
                    </p>
                    <h3 className="mt-1 font-serif text-xl font-bold text-hitam-900">{item.judul}</h3>
                  </div>
                  <span className="border border-hitam-300 px-2 py-1 font-mono text-[10px] text-hitam-600">
                    {item.jumlahRsvp} {item.status === "DIBATALKAN" ? "RSVP tercatat" : "akan hadir"}
                  </span>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-hitam-600">{item.deskripsi}</p>
                {item.lokasi && <p className="mt-2 text-xs font-semibold text-hitam-700">Lokasi: {item.lokasi}</p>}
                <p className="mt-2 text-xs text-hitam-500">Selesai {waktuWib(item.selesaiAt)}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {dapatRsvp && ((ruangAktif && item.status === "TERJADWAL") || item.sudahRsvp) && (
                    <button
                      type="button"
                      onClick={() => void ubahRsvp(item)}
                      disabled={memuat !== null}
                      aria-pressed={item.sudahRsvp}
                      className={`min-h-10 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest disabled:opacity-50 ${item.sudahRsvp ? "border border-hitam-900 text-hitam-900" : "bg-hitam-900 text-white hover:bg-hitam-700"}`}
                    >
                      {memuat === item.id
                        ? "Menyimpan…"
                        : item.status === "DIBATALKAN"
                          ? "Hapus RSVP"
                          : item.sudahRsvp
                            ? "Batalkan RSVP"
                            : "Saya akan hadir"}
                    </button>
                  )}
                  {dapatKelola && ruangAktif && item.status === "TERJADWAL" && (
                    <button
                      type="button"
                      onClick={() => void batalkanAcara(item)}
                      disabled={memuat !== null}
                      className="min-h-10 border border-gmnimerah-600 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 disabled:opacity-50"
                    >
                      Batalkan acara
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
