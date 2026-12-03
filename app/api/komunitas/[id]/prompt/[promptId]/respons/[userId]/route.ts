import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { lewatRateLimit } from "@/lib/rate-limit";
import { apakahSalingDiblokir } from "@/lib/blokir";

type KonteksRespons = {
  params: Promise<{ id: string; promptId: string; userId: string }>;
};

export async function POST(_request: Request, { params }: KonteksRespons) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Masuk sebagai kader aktif terlebih dahulu." }, { status: 401 });
  }
  const { id, promptId, userId } = await params;
  if (userId === user.id) {
    return NextResponse.json({ error: "Anda tidak dapat melaporkan respons sendiri." }, { status: 400 });
  }
  const anggota = await prisma.keanggotaanRuang.findUnique({
    where: { ruangId_userId: { ruangId: id, userId: user.id } },
    select: { ruangId: true },
  });
  if (!anggota || await apakahSalingDiblokir(user.id, userId)) {
    return NextResponse.json({ error: "Respons tidak ditemukan di ruang ini." }, { status: 404 });
  }
  const prompt = await prisma.promptKomunitas.findFirst({
    where: { id: promptId, ruangId: id },
    select: { id: true },
  });
  if (!prompt) {
    return NextResponse.json({ error: "Prompt tidak ditemukan di ruang ini." }, { status: 404 });
  }
  if (!(await lewatRateLimit(`komunitas-prompt-lapor:${user.id}`, 10, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Terlalu banyak laporan. Coba lagi nanti." }, { status: 429 });
  }
  try {
    const hasil = await prisma.responsPromptKomunitas.updateMany({
      where: { promptId, userId, status: "TAMPIL" },
      data: { jumlahLaporan: { increment: 1 } },
    });
    if (hasil.count === 0) {
      return NextResponse.json({ error: "Respons tidak ditemukan atau sudah ditinjau." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[komunitas/prompt/respons] Gagal menerima laporan:", error);
    return NextResponse.json({ error: "Gagal mengirim laporan." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: KonteksRespons) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Masuk sebagai kader aktif terlebih dahulu." }, { status: 401 });
  }
  const { id, promptId, userId } = await params;
  const respons = await prisma.responsPromptKomunitas.findFirst({
    where: { promptId, userId, prompt: { ruangId: id }, status: "TAMPIL" },
    select: {
      promptId: true,
      userId: true,
      jumlahLaporan: true,
      prompt: { select: { ruang: { select: { moderatorId: true } } } },
    },
  });
  if (!respons) {
    return NextResponse.json({ error: "Respons tidak ditemukan atau sudah ditinjau." }, { status: 404 });
  }

  const milikSendiri = respons.userId === user.id;
  const dapatKelola =
    respons.prompt.ruang.moderatorId === user.id || user.permissions.includes("komunitas.kelola");
  if (!milikSendiri && (!dapatKelola || respons.jumlahLaporan === 0)) {
    return NextResponse.json({ error: "Hanya pemilik respons atau moderator yang dapat menghapusnya." }, { status: 403 });
  }

  try {
    if (milikSendiri) {
      await prisma.responsPromptKomunitas.delete({
        where: { promptId_userId: { promptId, userId } },
      });
    } else {
      await prisma.$transaction(async (tx) => {
        await tx.responsPromptKomunitas.update({
          where: { promptId_userId: { promptId, userId } },
          data: { status: "DISEMBUNYIKAN" },
        });
        await tx.auditLog.create({
          data: {
            aktorId: user.id,
            aksi: "komunitas.prompt-respons.hide",
            entitasTipe: "ResponsPromptKomunitas",
            entitasId: `${promptId}:${userId}`,
            dataSebelum: { status: "TAMPIL", jumlahLaporan: respons.jumlahLaporan },
            dataSesudah: { status: "DISEMBUNYIKAN" },
          },
        });
      });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[komunitas/prompt/respons] Gagal menghapus respons:", error);
    return NextResponse.json({ error: "Gagal menghapus respons." }, { status: 500 });
  }
}
