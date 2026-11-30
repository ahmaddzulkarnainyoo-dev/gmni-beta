import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getActiveSessionUser();
  if (!user) return NextResponse.json({ error: "Masuk dulu untuk memberi apresiasi." }, { status: 401 });
  const { id } = await params;
  const post = await prisma.postinganKader.findFirst({ where: { id, status: "TERBIT" }, select: { id: true } });
  if (!post) return NextResponse.json({ error: "Postingan tidak ditemukan." }, { status: 404 });
  const existing = await prisma.reaksiPostingan.findUnique({ where: { postinganId_userId: { postinganId: id, userId: user.id } } });
  if (existing) await prisma.reaksiPostingan.delete({ where: { id: existing.id } });
  else await prisma.reaksiPostingan.create({ data: { postinganId: id, userId: user.id } });
  const total = await prisma.reaksiPostingan.count({ where: { postinganId: id } });
  return NextResponse.json({ ok: true, aktif: !existing, total });
}
