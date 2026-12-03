import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { lewatRateLimit } from "@/lib/rate-limit";

function teks(value: unknown): string | null {
  return typeof value === "string" ? value.trim() : null;
}

function adalahObjek(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function tanggal(value: unknown): Date | null {
  if (typeof value !== "string" || !/(Z|[+-]\d{2}:\d{2})$/.test(value)) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getActiveSessionUser();
  if (!user) return NextResponse.json({ error: "Masuk sebagai kader aktif terlebih dahulu." }, { status: 401 });
  if (!user.permissions.includes("artikel.buat") && !user.permissions.includes("komunitas.kelola")) {
    return NextResponse.json({ error: "Akun ini belum dapat mengelola kegiatan komunitas." }, { status: 403 });
  }
  if (!(await lewatRateLimit(`komunitas-acara-buat:${user.id}`, 10, 24 * 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Terlalu banyak membuat acara. Coba lagi besok." }, { status: 429 });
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
    return NextResponse.json({ error: "Hanya moderator ruang yang dapat membuat acara." }, { status: 403 });
  }

  let isi: unknown;
  try {
    isi = await request.json();
  } catch {
    return NextResponse.json({ error: "Isi permintaan tidak valid." }, { status: 400 });
  }
  if (!adalahObjek(isi)) {
    return NextResponse.json({ error: "Isi permintaan harus berupa objek." }, { status: 400 });
  }
  const body = isi;

  const judul = teks(body.judul);
  const deskripsi = teks(body.deskripsi);
  const lokasi = teks(body.lokasi);
  const mulaiAt = tanggal(body.mulaiAt);
  const selesaiAt = tanggal(body.selesaiAt);
  if (!judul || judul.length < 4 || judul.length > 100) {
    return NextResponse.json({ error: "Judul acara harus 4–100 karakter." }, { status: 400 });
  }
  if (!deskripsi || deskripsi.length < 20 || deskripsi.length > 2000) {
    return NextResponse.json({ error: "Deskripsi acara harus 20–2.000 karakter." }, { status: 400 });
  }
  if (lokasi && lokasi.length > 160) {
    return NextResponse.json({ error: "Lokasi maksimal 160 karakter." }, { status: 400 });
  }
  if (!mulaiAt || !selesaiAt || mulaiAt <= new Date() || selesaiAt <= mulaiAt) {
    return NextResponse.json({ error: "Waktu acara harus valid, dimulai di masa depan, dan selesai setelah dimulai." }, { status: 400 });
  }

  try {
    const acara = await prisma.$transaction(async (tx) => {
      const dibuat = await tx.acaraKomunitas.create({
        data: {
          ruangId: id,
          judul,
          deskripsi,
          lokasi: lokasi || null,
          mulaiAt,
          selesaiAt,
          dibuatOlehId: user.id,
        },
        select: { id: true, judul: true },
      });
      await tx.auditLog.create({
        data: {
          aktorId: user.id,
          aksi: "komunitas.acara.create",
          entitasTipe: "AcaraKomunitas",
          entitasId: dibuat.id,
          dataSesudah: { ruangId: id, judul, mulaiAt: mulaiAt.toISOString() },
        },
      });
      return dibuat;
    });
    return NextResponse.json({ ok: true, acara }, { status: 201 });
  } catch (error) {
    console.error("[komunitas/acara] Gagal membuat acara:", error);
    return NextResponse.json({ error: "Gagal membuat acara komunitas." }, { status: 500 });
  }
}
