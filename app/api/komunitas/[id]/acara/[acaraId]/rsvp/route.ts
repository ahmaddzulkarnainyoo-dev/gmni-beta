import { NextResponse } from "next/server";
import { getActiveSessionUser } from "@/lib/session";
import { lewatRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

async function ambilKader() {
  const user = await getActiveSessionUser();
  if (!user) return { error: NextResponse.json({ error: "Masuk sebagai kader aktif terlebih dahulu." }, { status: 401 }) };
  if (!user.permissions.includes("artikel.buat")) {
    return { error: NextResponse.json({ error: "Akun ini belum dapat RSVP acara komunitas." }, { status: 403 }) };
  }
  return { user };
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; acaraId: string }> },
) {
  const akses = await ambilKader();
  if (akses.error) return akses.error;
  const { id, acaraId } = await params;
  if (!(await lewatRateLimit(`komunitas-rsvp:${akses.user.id}`, 20, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Terlalu banyak perubahan RSVP. Coba lagi nanti." }, { status: 429 });
  }

  const acara = await prisma.acaraKomunitas.findFirst({
    where: {
      id: acaraId,
      ruangId: id,
      status: "TERJADWAL",
      mulaiAt: { gt: new Date() },
      ruang: { aktif: true },
    },
    select: { id: true },
  });
  if (!acara) return NextResponse.json({ error: "Acara tidak ditemukan atau sudah dimulai." }, { status: 404 });
  const anggota = await prisma.keanggotaanRuang.findUnique({
    where: { ruangId_userId: { ruangId: id, userId: akses.user.id } },
    select: { ruangId: true },
  });
  if (!anggota) return NextResponse.json({ error: "Bergabung ke ruang ini sebelum melakukan RSVP." }, { status: 403 });

  try {
    await prisma.rsvpAcaraKomunitas.upsert({
      where: { acaraId_userId: { acaraId, userId: akses.user.id } },
      create: { acaraId, userId: akses.user.id },
      update: {},
    });
    return NextResponse.json({ ok: true, rsvp: true });
  } catch (error) {
    console.error("[komunitas/rsvp] Gagal menyimpan RSVP:", error);
    return NextResponse.json({ error: "Gagal menyimpan RSVP." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; acaraId: string }> },
) {
  const akses = await ambilKader();
  if (akses.error) return akses.error;
  const { id, acaraId } = await params;
  if (!(await lewatRateLimit(`komunitas-rsvp:${akses.user.id}`, 20, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Terlalu banyak perubahan RSVP. Coba lagi nanti." }, { status: 429 });
  }
  const acaraAda = await prisma.acaraKomunitas.findFirst({
    where: { id: acaraId, ruangId: id },
    select: { id: true },
  });
  if (!acaraAda) return NextResponse.json({ error: "Acara tidak ditemukan." }, { status: 404 });

  await prisma.rsvpAcaraKomunitas.deleteMany({
    where: { acaraId, userId: akses.user.id },
  });
  return NextResponse.json({ ok: true, rsvp: false });
}
