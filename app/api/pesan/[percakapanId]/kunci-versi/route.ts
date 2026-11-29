import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";

/** GET /api/pesan/[percakapanId]/kunci-versi — ambil semua versi kunci
 * terwrap untuk percakapan ini. Client perlu semua versi untuk mendekripsi
 * pesan yang dienkripsi dengan kunci berbeda (forward secrecy).
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ percakapanId: string }> },
) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Harus masuk." }, { status: 401 });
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

  const kunci = await prisma.kunciPercakapan.findMany({
    where: { percakapanId, userId: user.id },
    select: {
      versi: true,
      kunciTerenkripsi: true,
      dibuatAt: true,
    },
    orderBy: { versi: "asc" },
  });

  return NextResponse.json({ ok: true, kunci });
}