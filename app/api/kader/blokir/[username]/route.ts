import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { lewatRateLimit } from "@/lib/rate-limit";

type Params = { params: Promise<{ username: string }> };

async function ambilTarget(username: string) {
  return prisma.user.findUnique({
    where: { username },
    select: { id: true, statusAkun: true },
  });
}

export async function POST(_request: Request, { params }: Params) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Masuk terlebih dahulu." }, { status: 401 });
  }
  if (!lewatRateLimit(`blokir-kader:${user.id}`, 20, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Terlalu banyak perubahan blokir. Coba lagi nanti." }, { status: 429 });
  }

  const { username } = await params;
  const target = await ambilTarget(username);
  if (!target || target.statusAkun !== "AKTIF") {
    return NextResponse.json({ error: "Kader tidak ditemukan." }, { status: 404 });
  }
  if (target.id === user.id) {
    return NextResponse.json({ error: "Tidak dapat memblokir akun sendiri." }, { status: 400 });
  }

  try {
    await prisma.$transaction([
      prisma.blokirKader.upsert({
        where: {
          pemblokirId_diblokirId: {
            pemblokirId: user.id,
            diblokirId: target.id,
          },
        },
        create: { pemblokirId: user.id, diblokirId: target.id },
        update: {},
      }),
      prisma.follower.deleteMany({
        where: {
          OR: [
            { pengikutId: user.id, diikutiId: target.id },
            { pengikutId: target.id, diikutiId: user.id },
          ],
        },
      }),
    ]);
    return NextResponse.json({ ok: true, diblokir: true });
  } catch (error) {
    console.error("[blokir] Gagal memblokir kader:", error);
    return NextResponse.json({ error: "Gagal memblokir kader." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Masuk terlebih dahulu." }, { status: 401 });
  }
  if (!lewatRateLimit(`blokir-kader:${user.id}`, 20, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Terlalu banyak perubahan blokir. Coba lagi nanti." }, { status: 429 });
  }

  const { username } = await params;
  const target = await ambilTarget(username);
  if (!target) {
    return NextResponse.json({ error: "Kader tidak ditemukan." }, { status: 404 });
  }

  try {
    await prisma.blokirKader.deleteMany({
      where: { pemblokirId: user.id, diblokirId: target.id },
    });
    return NextResponse.json({ ok: true, diblokir: false });
  } catch (error) {
    console.error("[blokir] Gagal membuka blokir kader:", error);
    return NextResponse.json({ error: "Gagal membuka blokir kader." }, { status: 500 });
  }
}
