import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";

type FilterKey = "SEMUA" | "TAMPIL" | "DISEMBUNYIKAN" | "DILAPORKAN";
type StatusKomentarF = "TAMPIL" | "DISEMBUNYIKAN";

const FILTER: Record<string, FilterKey> = {
  SEMUA: "SEMUA",
  TAMPIL: "TAMPIL",
  DISEMBUNYIKAN: "DISEMBUNYIKAN",
  DILAPORKAN: "DILAPORKAN",
};

/** GET /api/admin/komentar?status=...&cursor=... — daftar komentar untuk moderasi (blueprint 8.3). */
export async function GET(request: Request) {
  await requirePermission("komentar.moderasi");

  const { searchParams } = new URL(request.url);
  const key = (searchParams.get("status") ?? "SEMUA").toUpperCase();
  const filter: FilterKey = FILTER[key] ?? "SEMUA";
  const cursor = searchParams.get("cursor") ?? undefined;

  const where =
    filter === "SEMUA"
      ? {}
      : filter === "DILAPORKAN"
        ? { status: "TAMPIL" as const, jumlahLaporan: { gt: 0 } }
        : { status: filter as StatusKomentarF };

  const take = Math.min(Math.max(Number(searchParams.get("take")) || 20, 1), 100);

  const komentar = await prisma.komentar.findMany({
    where,
    orderBy: [{ jumlahLaporan: "desc" }, { tanggal: "desc" }],
    take: take + 1,
    ...(cursor ? { cursor: { id: cursor } } : {}),
    include: {
      artikel: { select: { judul: true, slug: true } },
      penulis: { select: { id: true, namaLengkap: true, username: true } },
    },
  });

  const hasMore = komentar.length > take;
  const data = hasMore ? komentar.slice(0, take) : komentar;
  const nextCursor = hasMore ? data[take - 1].id : null;

  return NextResponse.json({
    komentar: data,
    nextCursor,
    hasMore,
  });
}
