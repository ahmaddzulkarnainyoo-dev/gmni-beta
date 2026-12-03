import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { lewatRateLimit } from "@/lib/rate-limit";

function adalahObjek(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; jajakPendapatId: string }> },
) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Masuk sebagai kader aktif terlebih dahulu." }, { status: 401 });
  }
  if (!user.permissions.includes("artikel.buat")) {
    return NextResponse.json({ error: "Akun ini belum dapat memberikan suara." }, { status: 403 });
  }

  let isiPermintaan: unknown;
  try {
    isiPermintaan = await request.json();
  } catch {
    return NextResponse.json({ error: "Isi permintaan tidak valid." }, { status: 400 });
  }
  if (!adalahObjek(isiPermintaan) || typeof isiPermintaan.pilihanId !== "string") {
    return NextResponse.json({ error: "Pilih satu jawaban yang tersedia." }, { status: 400 });
  }
  const pilihanId = isiPermintaan.pilihanId.trim();
  if (!pilihanId || pilihanId.length > 64) {
    return NextResponse.json({ error: "Pilihan polling tidak valid." }, { status: 400 });
  }

  const { id, jajakPendapatId } = await params;
  if (!(await lewatRateLimit(`komunitas-poll-suara:${user.id}`, 30, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Terlalu banyak perubahan suara. Coba lagi nanti." }, { status: 429 });
  }

  const jajakPendapat = await prisma.jajakPendapatKomunitas.findFirst({
    where: { id: jajakPendapatId, ruangId: id },
    select: { id: true, tutupAt: true, ruang: { select: { aktif: true } } },
  });
  if (!jajakPendapat) {
    return NextResponse.json({ error: "Polling tidak ditemukan di ruang ini." }, { status: 404 });
  }
  if (!jajakPendapat.ruang.aktif || jajakPendapat.tutupAt <= new Date()) {
    return NextResponse.json({ error: "Polling sudah ditutup atau ruang sedang tidak aktif." }, { status: 409 });
  }

  const anggota = await prisma.keanggotaanRuang.findUnique({
    where: { ruangId_userId: { ruangId: id, userId: user.id } },
    select: { ruangId: true },
  });
  if (!anggota) {
    return NextResponse.json({ error: "Bergabung ke ruang ini sebelum memberikan suara." }, { status: 403 });
  }

  const pilihanAda = await prisma.pilihanJajakPendapat.findFirst({
    where: { id: pilihanId, jajakPendapatId },
    select: { id: true },
  });
  if (!pilihanAda) {
    return NextResponse.json({ error: "Pilihan tersebut tidak tersedia pada polling ini." }, { status: 400 });
  }

  try {
    await prisma.suaraJajakPendapat.upsert({
      where: { jajakPendapatId_userId: { jajakPendapatId, userId: user.id } },
      create: { jajakPendapatId, pilihanId, userId: user.id },
      update: { pilihanId },
    });
    const pilihan = await prisma.pilihanJajakPendapat.findMany({
      where: { jajakPendapatId },
      orderBy: { urutan: "asc" },
      select: {
        id: true,
        teks: true,
        _count: { select: { suara: true } },
      },
    });
    return NextResponse.json({
      ok: true,
      pilihan: pilihan.map((item) => ({
        id: item.id,
        teks: item.teks,
        jumlahSuara: item._count.suara,
      })),
    });
  } catch (error) {
    console.error("[komunitas/jajak-pendapat/suara] Gagal menyimpan suara:", error);
    return NextResponse.json({ error: "Gagal menyimpan suara." }, { status: 500 });
  }
}
