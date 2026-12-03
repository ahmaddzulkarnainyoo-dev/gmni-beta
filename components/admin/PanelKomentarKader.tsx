"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type KomentarKaderAdmin = {
  id: string;
  isi: string;
  status: "TAMPIL" | "DISEMBUNYIKAN";
  jumlahLaporan: number;
  createdAt: string;
  parentId: string | null;
  penulis: { namaLengkap: string; username: string };
  postingan: { id: string; isi: string };
};

const GAYA_TOMBOL =
  "border-2 border-hitam-900 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest transition-colors hover:bg-hitam-900 hover:text-white disabled:opacity-50";

export function PanelKomentarKader({ komentar }: { komentar: KomentarKaderAdmin[] }) {
  const router = useRouter();
  const [memuat, setMemuat] = useState<string | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const [eror, setEror] = useState<string | null>(null);

  async function aksi(id: string, aksi: "SEMBUNYIKAN" | "TAMPILKAN" | "BENARKAN_LAPORAN") {
    if (aksi === "SEMBUNYIKAN" && !confirm("Sembunyikan komentar kader ini?")) return;
    if (aksi === "BENARKAN_LAPORAN" && !confirm("Tandai laporan ini sudah ditinjau?")) return;
    setMemuat(id);
    setPesan(null);
    setEror(null);
    try {
      const res = await fetch(`/api/admin/komentar-kader/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aksi }),
      });
      const data = (await res.json()) as { error?: string; ok?: boolean };
      if (!res.ok || !data.ok) {
        setEror(data.error ?? "Gagal memproses komentar kader.");
        return;
      }
      setPesan("Perubahan tersimpan.");
      router.refresh();
    } catch {
      setEror("Tidak dapat menghubungi server.");
    } finally {
      setMemuat(null);
    }
  }

  async function hapus(id: string) {
    if (!confirm("Hapus komentar ini dan seluruh balasannya secara permanen?")) return;
    setMemuat(id);
    setPesan(null);
    setEror(null);
    try {
      const res = await fetch(`/api/admin/komentar-kader/${id}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: string; ok?: boolean };
      if (!res.ok || !data.ok) {
        setEror(data.error ?? "Gagal menghapus komentar kader.");
        return;
      }
      setPesan("Komentar dihapus.");
      router.refresh();
    } catch {
      setEror("Tidak dapat menghubungi server.");
    } finally {
      setMemuat(null);
    }
  }

  return (
    <section className="mt-10 border-t-4 border-gmnimerah-500 pt-6">
      <div className="border-b-2 border-hitam-900 pb-3">
        <h2 className="font-serif text-xl font-extrabold text-hitam-900">Laporan Suara Kader</h2>
        <p className="mt-1 text-sm text-hitam-500">
          Komentar dan balasan yang dilaporkan, dengan konteks postingan asal.
        </p>
      </div>
      {pesan && <p role="status" className="mt-4 border-2 border-hitam-900 bg-kertas-200 px-3 py-2 text-sm font-semibold">{pesan}</p>}
      {eror && <p role="alert" className="mt-4 border-2 border-gmnimerah-500 bg-gmnimerah-50 px-3 py-2 text-sm font-semibold text-gmnimerah-700">{eror}</p>}
      {komentar.length === 0 ? (
        <p className="mt-5 border-2 border-dashed border-hitam-300 p-6 text-center text-sm text-hitam-500">
          Belum ada laporan komentar Suara Kader.
        </p>
      ) : (
        <ul className="mt-5 space-y-4">
          {komentar.map((item) => (
            <li key={item.id} className="border-2 border-hitam-900 bg-white p-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-600">
                  {item.penulis.namaLengkap} · @{item.penulis.username}
                </p>
                {item.parentId && <span className="font-mono text-[10px] uppercase tracking-widest text-hitam-500">Balasan</span>}
                {item.status === "DISEMBUNYIKAN" && <span className="bg-hitam-900 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-white">Tersembunyi</span>}
                <span className="bg-gmnimerah-100 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-gmnimerah-700">
                  Dilaporkan {item.jumlahLaporan}×
                </span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-hitam-800">{item.isi}</p>
              <div className="mt-3 border-l-2 border-hitam-200 pl-3">
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-500">Postingan terkait</p>
                <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-hitam-700">{item.postingan.isi}</p>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <time dateTime={item.createdAt} className="font-mono text-[10px] uppercase tracking-widest text-hitam-500">
                  {new Date(item.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                </time>
                <div className="flex flex-wrap gap-2">
                  {item.status === "TAMPIL" ? (
                    <button type="button" onClick={() => aksi(item.id, "SEMBUNYIKAN")} disabled={memuat === item.id} className={GAYA_TOMBOL}>Sembunyikan</button>
                  ) : (
                    <button type="button" onClick={() => aksi(item.id, "TAMPILKAN")} disabled={memuat === item.id} className={GAYA_TOMBOL}>Tampilkan</button>
                  )}
                  {item.jumlahLaporan > 0 && <button type="button" onClick={() => aksi(item.id, "BENARKAN_LAPORAN")} disabled={memuat === item.id} className={GAYA_TOMBOL}>Benarkan laporan</button>}
                  <button type="button" onClick={() => hapus(item.id)} disabled={memuat === item.id} className={GAYA_TOMBOL}>Hapus</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
