import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { lewatRateLimit } from "@/lib/rate-limit";

function adalahObjek(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Masuk sebagai kader aktif terlebih dahulu." }, { status: 401 });
  }
  if (!user.permissions.includes("artikel.buat") && !user.permissions.includes("komunitas.kelola")) {
    return NextResponse.json({ error: "Akun ini belum dapat membuat polling komunitas." }, { status: 403 });
  }

  const { id } = await params;
  const ruang = await prisma.ruangKomunitas.findUnique({
    where: { id },
    select: { id: true, aktif: true, moderatorId: true },
  });
  if (!ruang || !ruang.aktif) {
    return NextResponse.json({ error: "Ruang komunitas tidak ditemukan atau sedang ditutup." }, { status: 404 });
  }
  if (ruang.moderatorId !== user.id && !user.permissions.includes("komunitas.kelola")) {
    return NextResponse.json({ error: "Hanya moderator ruang yang dapat membuat polling." }, { status: 403 });
  }
  if (!(await lewatRateLimit(`komunitas-poll-buat:${user.id}`, 5, 24 * 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Batas membuat polling hari ini tercapai. Coba lagi besok." }, { status: 429 });
  }

  let isiPermintaan: unknown;
  try {
    isiPermintaan = await request.json();
  } catch {
    return NextResponse.json({ error: "Isi permintaan tidak valid." }, { status: 400 });
  }
  if (!adalahObjek(isiPermintaan)) {
    return NextResponse.json({ error: "Isi permintaan harus berupa objek." }, { status: 400 });
  }

  const pertanyaan = typeof isiPermintaan.pertanyaan === "string" ? isiPermintaan.pertanyaan.trim() : "";
  const pilihanInput = isiPermintaan.pilihan;
  if (pertanyaan.length < 8 || pertanyaan.length > 180) {
    return NextResponse.json({ error: "Pertanyaan polling harus 8–180 karakter." }, { status: 400 });
  }
  if (!Array.isArray(pilihanInput) || pilihanInput.length < 2 || pilihanInput.length > 6) {
    return NextResponse.json({ error: "Polling harus memiliki 2–6 pilihan." }, { status: 400 });
  }
  const pilihan = pilihanInput.map((item) => typeof item === "string" ? item.trim() : "");
  if (pilihan.some((item) => item.length < 1 || item.length > 80)) {
    return NextResponse.json({ error: "Setiap pilihan harus 1–80 karakter." }, { status: 400 });
  }
  if (new Set(pilihan.map((item) => item.toLowerCase())).size !== pilihan.length) {
    return NextResponse.json({ error: "Pilihan polling tidak boleh berulang." }, { status: 400 });
  }

  try {
    const hasil = await prisma.$transaction(async (tx) => {
      const jajakPendapat = await tx.jajakPendapatKomunitas.create({
        data: {
          ruangId: id,
          pertanyaan,
          tutupAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          dibuatOlehId: user.id,
          pilihan: {
            create: pilihan.map((teks, urutan) => ({ teks, urutan })),
          },
        },
        select: { id: true },
      });
      await tx.auditLog.create({
        data: {
          aktorId: user.id,
          aksi: "komunitas.poll.create",
          entitasTipe: "JajakPendapatKomunitas",
          entitasId: jajakPendapat.id,
          dataSesudah: { ruangId: id, pertanyaan, jumlahPilihan: pilihan.length },
        },
      });
      return jajakPendapat;
    });

    return NextResponse.json({ ok: true, id: hasil.id }, { status: 201 });
  } catch (error) {
    console.error("[komunitas/jajak-pendapat] Gagal membuat polling:", error);
    return NextResponse.json({ error: "Gagal membuat polling komunitas." }, { status: 500 });
  }
}
