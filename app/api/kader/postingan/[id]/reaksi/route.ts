import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { lewatRateLimit } from "@/lib/rate-limit";
import { simpanNotifikasiInteraksi } from "@/lib/notifikasi-interaksi";
import { apakahSalingDiblokir } from "@/lib/blokir";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getActiveSessionUser();
  if (!user) return NextResponse.json({ error: "Masuk dulu untuk memberi apresiasi." }, { status: 401 });
  if (!lewatRateLimit(`reaksi-postingan:${user.id}`, 60, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Terlalu banyak perubahan apresiasi. Coba lagi nanti." }, { status: 429 });
  }
  const { id } = await params;
  const post = await prisma.postinganKader.findFirst({
    where: { id, status: "TERBIT" },
    select: { id: true, penulisId: true },
  });
  if (!post) return NextResponse.json({ error: "Postingan tidak ditemukan." }, { status: 404 });
  if (await apakahSalingDiblokir(user.id, post.penulisId)) {
    return NextResponse.json({ error: "Interaksi dibatasi oleh pengaturan blokir." }, { status: 403 });
  }
  const existing = await prisma.reaksiPostingan.findUnique({ where: { postinganId_userId: { postinganId: id, userId: user.id } } });
  if (existing) await prisma.reaksiPostingan.delete({ where: { id: existing.id } });
  else {
    await prisma.reaksiPostingan.create({ data: { postinganId: id, userId: user.id } });
    if (post.penulisId !== user.id) {
      try {
        await simpanNotifikasiInteraksi({
          id: `interaksi-apresiasi-${id}-${user.id}`,
          userId: post.penulisId,
          judul: "Suara kadermu mendapat apresiasi",
          isi: `${user.name} mengapresiasi postinganmu.`,
          tautan: `/dasbor/feed#post-${id}`,
        });
      } catch (error) {
        console.error("[reaksi-postingan] Gagal membuat notifikasi interaksi:", error);
      }
    }
  }
  const total = await prisma.reaksiPostingan.count({ where: { postinganId: id } });
  return NextResponse.json({ ok: true, aktif: !existing, total });
}
