import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";

/** GET /api/pesan/[percakapanId]/kunci — ambil kunci simetri terwrap
 * untuk percakapan ini (E2EE). Hanya anggota room yang bisa akses. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ percakapanId: string }> },
) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Harus masuk terlebih dahulu." },
      { status: 401 },
    );
  }

  const { percakapanId } = await params;

  const anggota = await prisma.anggotaPercakapan.findUnique({
    where: { percakapanId_userId: { percakapanId, userId: user.id } },
  });
  if (!anggota) {
    return NextResponse.json(
      { error: "Percakapan tidak ditemukan." },
      { status: 404 },
    );
  }

  const kunci = await prisma.kunciPercakapan.findFirst({
    where: { percakapanId, userId: user.id },
    orderBy: { versi: "desc" },
  });
  if (!kunci) {
    return NextResponse.json(
      { error: "Kunci percakapan belum tersedia. Mulai kirim pesan terlebih dahulu." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    ok: true,
    kunciTerenkripsi: kunci.kunciTerenkripsi,
  });
}