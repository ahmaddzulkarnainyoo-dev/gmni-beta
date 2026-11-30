import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";
import { PanelKomentar } from "@/components/admin/PanelKomentar";

export const metadata: Metadata = { title: "Moderasi Komentar" };
export const dynamic = "force-dynamic";

export default async function HalamanKomentar({ searchParams }: { searchParams: Promise<{ status?: string; cursor?: string }> }) {
  await requirePermission("komentar.moderasi");
  const { status, cursor } = await searchParams;
  const value = (status ?? "SEMUA").toUpperCase();
  const filter = value === "TAMPIL" || value === "DISEMBUNYIKAN" || value === "DILAPORKAN" ? value : "SEMUA";
  const where = filter === "SEMUA" ? {} : filter === "DILAPORKAN" ? { status: "TAMPIL" as const, jumlahLaporan: { gt: 0 } } : { status: filter as "TAMPIL" | "DISEMBUNYIKAN" };
  const take = 20;
  const rows = await prisma.komentar.findMany({ where, orderBy: [{ jumlahLaporan: "desc" }, { tanggal: "desc" }], take: take + 1, ...(cursor ? { cursor: { id: cursor } } : {}), include: { artikel: { select: { judul: true, slug: true } }, penulis: { select: { id: true, namaLengkap: true, username: true } } } });
  const hasMore = rows.length > take;
  const data = hasMore ? rows.slice(0, take) : rows;
  const nextCursor = hasMore ? data[data.length - 1]?.id ?? null : null;
  return <div className="mx-auto max-w-5xl"><div className="border-b-2 border-hitam-900 pb-3"><h1 className="font-serif text-2xl font-extrabold text-hitam-900 md:text-3xl">Moderasi Komentar</h1><p className="mt-1 text-sm text-hitam-500">Sembunyikan, hapus, atau benarkan laporan komentar publik.</p></div><PanelKomentar aktif={filter} komentar={data.map((k) => ({ id: k.id, isi: k.isi, status: k.status, jumlahLaporan: k.jumlahLaporan, tanggal: k.tanggal.toISOString(), namaTamu: k.namaTamu, artikel: k.artikel, penulis: k.penulis }))} nextCursor={nextCursor} hasMore={hasMore} /></div>;
}
