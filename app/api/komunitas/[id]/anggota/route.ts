import { NextResponse } from "next/server";
import { getActiveSessionUser } from "@/lib/session";
import { lewatRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

async function kaderAktif() {
  const user = await getActiveSessionUser();
  if (!user) return { error: NextResponse.json({ error: "Masuk sebagai kader aktif terlebih dahulu." }, { status: 401 }) };
  if (!user.permissions.includes("artikel.buat")) {
    return { error: NextResponse.json({ error: "Akun ini belum dapat bergabung ke komunitas." }, { status: 403 }) };
  }
  return { user };
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const akses = await kaderAktif();
  if (akses.error) return akses.error;
  const { id } = await params;
  if (!(await lewatRateLimit(`komunitas-anggota:${akses.user.id}`, 30, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Terlalu banyak perubahan keanggotaan. Coba lagi nanti." }, { status: 429 });
  }

  const ruang = await prisma.ruangKomunitas.findFirst({
    where: { id, aktif: true },
    select: { id: true },
  });
  if (!ruang) return NextResponse.json({ error: "Ruang komunitas tidak ditemukan atau sedang ditutup." }, { status: 404 });

  try {
    await prisma.keanggotaanRuang.upsert({
      where: { ruangId_userId: { ruangId: id, userId: akses.user.id } },
      create: { ruangId: id, userId: akses.user.id },
      update: {},
    });
    return NextResponse.json({ ok: true, bergabung: true });
  } catch (error) {
    console.error("[komunitas/anggota] Gagal bergabung:", error);
    return NextResponse.json({ error: "Gagal bergabung ke ruang komunitas." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const akses = await kaderAktif();
  if (akses.error) return akses.error;
  const { id } = await params;
  if (!(await lewatRateLimit(`komunitas-anggota:${akses.user.id}`, 30, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Terlalu banyak perubahan keanggotaan. Coba lagi nanti." }, { status: 429 });
  }

  await prisma.$transaction([
    prisma.keanggotaanRuang.deleteMany({
      where: { ruangId: id, userId: akses.user.id },
    }),
    prisma.rsvpAcaraKomunitas.deleteMany({
      where: {
        userId: akses.user.id,
        acara: { ruangId: id, mulaiAt: { gt: new Date() } },
      },
    }),
  ]);
  return NextResponse.json({ ok: true, bergabung: false });
}
