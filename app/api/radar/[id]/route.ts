import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRadarAccess } from "@/lib/radar-access";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

function balasanAkses(status: number) {
  return NextResponse.json(
    { error: status === 401 ? "Sesi tidak aktif." : "Tidak memiliki izin Radar." },
    { status },
  );
}

export async function GET(_request: Request, { params }: Context) {
  const access = await getRadarAccess();
  if (!access.user) return balasanAkses(access.status);
  const { id } = await params;
  const laporan = await prisma.radarLaporan.findFirst({
    where: { id, userId: access.user.id },
    include: {
      sumber: { orderBy: { id: "asc" } },
      pola: { orderBy: { confidence: "desc" } },
      chatSesi: { orderBy: { createdAt: "asc" }, take: 40 },
    },
  });
  if (!laporan) return NextResponse.json({ error: "Laporan tidak ditemukan." }, { status: 404 });
  return NextResponse.json({ laporan });
}

export async function DELETE(_request: Request, { params }: Context) {
  const access = await getRadarAccess();
  if (!access.user) return balasanAkses(access.status);
  const { id } = await params;
  const deleted = await prisma.radarLaporan.deleteMany({
    where: { id, userId: access.user.id },
  });
  if (!deleted.count) return NextResponse.json({ error: "Laporan tidak ditemukan." }, { status: 404 });
  return NextResponse.json({ ok: true });
}