"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { StatusArtikel } from "@prisma/client";
import { LABEL_STATUS, GAYA_STATUS } from "@/lib/label-status";
import { TombolAjukan } from "@/components/dasbor/TombolAjukan";
import { TombolArsipTulisan } from "@/components/dasbor/TombolArsipTulisan";
import { cn } from "@/lib/utils";

type Tulisan = {
  id: string; judul: string; slug: string; status: StatusArtikel;
  visibilitasPenulis: string; catatanRevisi: string | null;
  tanggalTerbit: Date | null; updatedAt: Date; kategori: { nama: string };
};

const FILTER = ["SEMUA", "DRAFT", "DIAJUKAN", "DIMINTA_REVISI", "TERBIT", "DIARSIPKAN"];
const namaFilter: Record<string, string> = { SEMUA: "Semua", DRAFT: "Draf", DIAJUKAN: "Menunggu redaksi", DIMINTA_REVISI: "Perlu revisi", TERBIT: "Terbit", DIARSIPKAN: "Arsip" };
const ALUR_STATUS: StatusArtikel[] = ["DRAFT", "DIAJUKAN", "SEDANG_DITINJAU", "DIMINTA_REVISI", "DISETUJUI", "TERBIT"];
const PENJELASAN_STATUS: Record<string, string> = {
  DRAFT: "Tulisan masih kamu kerjakan dan belum dikirim ke redaksi.",
  DIAJUKAN: "Tulisan sudah masuk antrean redaksi.",
  SEDANG_DITINJAU: "Redaksi sedang membaca dan menilai tulisanmu.",
  DIMINTA_REVISI: "Ada catatan redaksi yang perlu kamu tindak lanjuti.",
  DISETUJUI: "Tulisan disetujui dan menunggu jadwal terbit.",
  TERBIT: "Tulisan sudah tampil untuk pembaca.",
  DITOLAK: "Pengajuan belum dapat diterima. Baca catatan redaksi.",
  DIARSIPKAN: "Tulisan disimpan di arsip dan tidak tampil di antrean aktif.",
};

export function DaftarTulisanSaya({ daftar }: { daftar: Tulisan[] }) {
  const [filter, setFilter] = useState("SEMUA");
  const [query, setQuery] = useState("");
  const counts = useMemo(() => FILTER.reduce((acc, key) => ({ ...acc, [key]: key === "SEMUA" ? daftar.length : daftar.filter((a) => a.status === key).length }), {} as Record<string, number>), [daftar]);
  const tampil = useMemo(() => daftar.filter((a) => (filter === "SEMUA" || a.status === filter) && a.judul.toLowerCase().includes(query.toLowerCase())), [daftar, filter, query]);
  const duplikat = useMemo(() => daftar.reduce((acc, a) => acc.set(a.judul, (acc.get(a.judul) ?? 0) + 1), new Map<string, number>()), [daftar]);
  const formatTanggal = (tanggal: Date) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(new Date(tanggal));
  const bisaDiajukan = (status: string) => status === "DRAFT" || status === "DIMINTA_REVISI";
  const bisaDiajukanUlang = (status: string) => status === "DITOLAK" || status === "DIARSIPKAN";
  const bisaDiarsipkan = (status: string) => ["DRAFT", "DIAJUKAN", "DIMINTA_REVISI", "DITOLAK"].includes(status);
  const bisaDikonfirmasi = (status: string) => status === "DIAJUKAN" || status === "SEDANG_DITINJAU";

  return <section className="mt-6 dashboard-writing-list">
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {["SEMUA", "DRAFT", "DIAJUKAN", "TERBIT"].map((key) => <button key={key} type="button" onClick={() => setFilter(key)} className={cn("rounded-sm border p-3 text-left transition-all duration-200 hover:-translate-y-0.5", filter === key ? "border-hitam-900 bg-hitam-900 text-white shadow-[3px_3px_0_#b51f2b]" : "border-hitam-200 bg-white text-hitam-900 hover:border-hitam-400")}><span className="block font-mono text-[10px] uppercase tracking-widest opacity-70">{namaFilter[key]}</span><strong className="mt-1 block font-serif text-2xl">{counts[key]}</strong></button>)}
    </div>
    <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex gap-1 overflow-x-auto border-b border-hitam-200 pb-1">{FILTER.map((key) => <button key={key} type="button" onClick={() => setFilter(key)} className={cn("whitespace-nowrap px-2 py-2 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors", filter === key ? "border-b-2 border-gmnimerah-500 text-gmnimerah-700" : "text-hitam-400 hover:text-hitam-900")}>{namaFilter[key]} <span className="opacity-60">{counts[key]}</span></button>)}</div>
      <label className="relative block sm:w-56"><span className="sr-only">Cari tulisan</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari judul…" className="w-full rounded-sm border border-hitam-300 bg-white px-3 py-2 text-sm outline-none transition-shadow focus:border-hitam-900 focus:ring-2 focus:ring-gmnimerah-100" /></label>
    </div>
    {tampil.length === 0 ? <p role="status" className="mt-8 border border-dashed border-hitam-300 bg-kertas-100 p-8 text-center text-sm text-hitam-500">Tidak ada tulisan yang cocok dengan filter ini.</p> : <ul className="mt-5 space-y-3">{tampil.map((a) => {
      const posisi = ALUR_STATUS.indexOf(a.status);
      const alur: StatusArtikel[] = posisi >= 0 ? ALUR_STATUS : a.status === "DITOLAK" || a.status === "DIARSIPKAN" ? ["DRAFT", "DIAJUKAN", a.status] : [a.status];
      const gayaStatus = GAYA_STATUS[a.status as StatusArtikel];
      const labelStatus = LABEL_STATUS[a.status as StatusArtikel];
      return <li key={a.id} className="dashboard-writing-card group rounded-sm border border-hitam-200 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-hitam-400 hover:shadow-[4px_4px_0_#e8ded0] sm:p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className={cn("border border-hitam-900 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest", GAYA_STATUS[a.status])}>{LABEL_STATUS[a.status]}</span><span className="font-mono text-[10px] uppercase tracking-wider text-hitam-400">{a.kategori.nama}</span>{(duplikat.get(a.judul) ?? 0) > 1 && <span className="rounded-full bg-kertas-150 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-hitam-500">{duplikat.get(a.judul)} versi judul ini</span>}</div><Link href={a.status === "TERBIT" ? `/artikel/${a.slug}` : `/dasbor/tulis?id=${a.id}`} className="mt-2 block rounded-sm font-serif text-lg font-bold leading-snug text-hitam-900 transition-colors hover:text-gmnimerah-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-500">{a.judul}</Link><p className="mt-1 text-xs text-hitam-400">Diperbarui {formatTanggal(a.updatedAt)}{a.tanggalTerbit ? ` · Terbit ${formatTanggal(a.tanggalTerbit)}` : ""}</p><details className="mt-3 rounded-sm border border-hitam-100 bg-kertas-100"><summary className="cursor-pointer px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-600 transition-colors hover:text-gmnimerah-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gmnimerah-500">Lihat alur status</summary><div className="border-t border-hitam-100 px-3 py-3"><p className="mb-3 text-xs text-hitam-600">{PENJELASAN_STATUS[a.status] ?? "Status tulisan sedang diproses."}</p><ol className="grid gap-2 sm:grid-cols-3">{alur.map((langkah, index) => { const aktif = langkah === a.status; const selesai = posisi >= 0 && index < posisi; return <li key={langkah} className={cn("flex items-center gap-2 text-xs", aktif ? "font-bold text-gmnimerah-700" : selesai ? "text-hitam-600" : "text-hitam-400")}><span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-mono text-[9px]", aktif ? "border-gmnimerah-500 bg-gmnimerah-50" : selesai ? "border-hitam-400 bg-hitam-100" : "border-hitam-200")}>{selesai ? "✓" : index + 1}</span>{LABEL_STATUS[langkah] ?? langkah}</li>; })}</ol></div></details>{(a.status === "DIMINTA_REVISI" || a.status === "DITOLAK") && a.catatanRevisi && <p className="mt-3 border-l-2 border-gmnimerah-500 bg-kertas-150 px-3 py-2 text-sm text-hitam-600"><strong className="font-mono text-[10px] uppercase tracking-widest text-gmnimerah-700">Catatan redaksi: </strong>{a.catatanRevisi}</p>}</div><div className="flex shrink-0 flex-wrap items-center justify-end gap-2 sm:max-w-[190px]">{bisaDiajukan(a.status) && <><Link href={`/dasbor/tulis?id=${a.id}`} className="rounded-sm border-2 border-hitam-900 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-900 transition-all hover:bg-hitam-900 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-500">{a.status === "DIMINTA_REVISI" ? "Perbaiki" : "Edit"}</Link><TombolAjukan id={a.id} /></>}{bisaDiajukanUlang(a.status) && <TombolAjukan id={a.id} mode="AJUKAN_ULANG" />}{bisaDiarsipkan(a.status) && <TombolArsipTulisan id={a.id} judul={a.judul} />}{bisaDikonfirmasi(a.status) && <span className="font-mono text-[10px] uppercase tracking-wider text-hitam-400">Menunggu redaksi</span>}</div></div></li>;
    })}</ul>}
  </section>;
}
