import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { lewatRateLimit } from "@/lib/rate-limit";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; komentarId: string }> },
) {
  const user = await getActiveSessionUser();
  if (!user) return NextResponse.json({ error: "Masuk terlebih dahulu untuk melaporkan komentar." }, { status: 401 });
  if (!(await lewatRateLimit(`lapor-komentar-postingan:${user.id}`, 10, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Terlalu banyak laporan. Coba lagi nanti." }, { status: 429 });
  }

  const { id, komentarId } = await params;
  const komentar = await prisma.komentarPostingan.findFirst({
    where: {
      id: komentarId,
      postinganId: id,
      status: "TAMPIL",
      postingan: { status: "TERBIT" },
    },
    select: { penulisId: true },
  });
  if (!komentar) return NextResponse.json({ error: "Komentar tidak ditemukan." }, { status: 404 });
  if (komentar.penulisId === user.id) {
    return NextResponse.json({ error: "Anda tidak dapat melaporkan komentar sendiri." }, { status: 400 });
  }

  await prisma.komentarPostingan.update({
    where: { id: komentarId },
    data: { jumlahLaporan: { increment: 1 } },
  });
  return NextResponse.json({ ok: true });
}
