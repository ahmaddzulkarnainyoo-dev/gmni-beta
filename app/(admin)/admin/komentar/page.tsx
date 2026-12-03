import type { Metadata } from "next";
import { requirePermission } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PanelKomentar } from "@/components/admin/PanelKomentar";
import { PanelKomentarKader } from "@/components/admin/PanelKomentarKader";

export const metadata: Metadata = { title: "Moderasi Komentar" };
export const dynamic = "force-dynamic";

export default async function HalamanKomentarAdmin({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; cursor?: string }>;
}) {
  await requirePermission("komentar.moderasi");

  const { status, cursor } = await searchParams;
  const f = (status ?? "SEMUA").toUpperCase();
  const filter =
    f === "DILAPORKAN"
      ? "DILAPORKAN"
      : f === "TAMPIL"
        ? "TAMPIL"
        : f === "DISEMBUNYIKAN"
          ? "DISEMBUNYIKAN"
          : "SEMUA";

  const take = 20;

  const { komentar, nextCursor, hasMore } = await fetch(
    `/api/admin/komentar?status=${filter}&cursor=${cursor ?? ""}&take=${take}`,
    { cache: "no-store" }
  ).then((res) => res.json());
  const komentarKader = await prisma.komentarPostingan.findMany({
    where: { jumlahLaporan: { gt: 0 } },
    orderBy: [{ jumlahLaporan: "desc" }, { createdAt: "desc" }],
    take: 100,
    select: {
      id: true,
      isi: true,
      status: true,
      jumlahLaporan: true,
      createdAt: true,
      parentId: true,
      penulis: { select: { namaLengkap: true, username: true } },
      postingan: { select: { id: true, isi: true } },
    },
  });

  return (
    <div className="mx-auto max-w-5xl">
      <div className="border-b-2 border-hitam-900 pb-3">
        <h1 className="font-serif text-2xl font-extrabold text-hitam-900 md:text-3xl">
          Moderasi Komentar
        </h1>
        <p className="mt-1 text-sm text-hitam-500">
          Sembunyikan, hapus, atau benarkan laporan komentar publik (blueprint 8.3).
        </p>
      </div>
      <PanelKomentar
        aktif={filter}
        komentar={komentar.map((k: {
          id: string;
          isi: string;
          status: "TAMPIL" | "DISEMBUNYIKAN";
          jumlahLaporan: number;
          tanggal: Date;
          namaTamu: string | null;
          artikel: { judul: string; slug: string };
          penulis: { id: string; namaLengkap: string; username: string } | null;
        }) => ({
          id: k.id,
          isi: k.isi,
          status: k.status,
          jumlahLaporan: k.jumlahLaporan,
          tanggal: k.tanggal.toISOString(),
          namaTamu: k.namaTamu,
          artikel: { judul: k.artikel.judul, slug: k.artikel.slug },
          penulis: k.penulis,
        }))}
        nextCursor={nextCursor}
        hasMore={hasMore}
      />
      <PanelKomentarKader
        komentar={komentarKader.map((item) => ({
          ...item,
          createdAt: item.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
