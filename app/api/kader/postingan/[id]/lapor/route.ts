import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { lewatRateLimit } from "@/lib/rate-limit";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getActiveSessionUser();
  if (!user) return NextResponse.json({ error: "Masuk terlebih dahulu untuk melaporkan postingan." }, { status: 401 });
  if (!lewatRateLimit(`lapor-postingan:${user.id}`, 10, 60 * 60 * 1000)) return NextResponse.json({ error: "Terlalu banyak laporan. Coba lagi nanti." }, { status: 429 });
  const { id } = await params;
  const postingan = await prisma.postinganKader.findFirst({ where: { id, status: "TERBIT" }, select: { id: true } });
  if (!postingan) return NextResponse.json({ error: "Postingan tidak ditemukan." }, { status: 404 });
  await prisma.postinganKader.update({ where: { id }, data: { jumlahLaporan: { increment: 1 } } });
  return NextResponse.json({ ok: true });
}
