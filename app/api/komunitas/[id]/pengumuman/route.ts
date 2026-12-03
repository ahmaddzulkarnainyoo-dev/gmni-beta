import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { lewatRateLimit } from "@/lib/rate-limit";

function adalahObjek(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function teks(value: unknown): string | null {
  return typeof value === "string" ? value.trim() : null;
}

function validasiTautan(value: unknown): { valid: true; tautan: string | null } | { valid: false } {
  if (value === undefined || value === null || value === "") {
    return { valid: true, tautan: null };
  }
  if (typeof value !== "string") return { valid: false };
  const teksTautan = value.trim();
  if (!teksTautan) return { valid: true, tautan: null };
  if (teksTautan.length > 500) return { valid: false };
  try {
    const url = new URL(teksTautan);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username.length > 0 ||
      url.password.length > 0
    ) {
      return { valid: false };
    }
    return { valid: true, tautan: url.toString() };
  } catch {
    return { valid: false };
  }
}

async function bolehKelola(ruangId: string, userId: string, permissions: string[]) {
  const ruang = await prisma.ruangKomunitas.findUnique({
    where: { id: ruangId },
    select: { id: true, aktif: true, moderatorId: true },
  });
  if (!ruang) return { ruang: null, izin: false };
  return {
    ruang,
    izin: ruang.moderatorId === userId || permissions.includes("komunitas.kelola"),
  };
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getActiveSessionUser();
  if (!user) return NextResponse.json({ error: "Masuk sebagai kader aktif terlebih dahulu." }, { status: 401 });
  const { id } = await params;
  const akses = await bolehKelola(id, user.id, user.permissions);
  if (!akses.ruang || !akses.ruang.aktif) {
    return NextResponse.json({ error: "Ruang komunitas tidak ditemukan atau sedang ditutup." }, { status: 404 });
  }
  if (!akses.izin) {
    return NextResponse.json({ error: "Hanya moderator ruang yang dapat menyematkan pengumuman." }, { status: 403 });
  }
  if (!(await lewatRateLimit(`komunitas-pengumuman:${user.id}`, 20, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Terlalu banyak perubahan pengumuman. Coba lagi nanti." }, { status: 429 });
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

  const judul = teks(isiPermintaan.judul);
  const isi = teks(isiPermintaan.isi);
  const validasiUrl = validasiTautan(isiPermintaan.tautanUrl);
  if (!judul || judul.length < 4 || judul.length > 100) {
    return NextResponse.json({ error: "Judul pengumuman harus 4–100 karakter." }, { status: 400 });
  }
  if (!isi || isi.length < 20 || isi.length > 2000) {
    return NextResponse.json({ error: "Isi pengumuman harus 20–2.000 karakter." }, { status: 400 });
  }
  if (!validasiUrl.valid) {
    return NextResponse.json({ error: "Tautan opsional harus berupa URL HTTP(S) yang valid." }, { status: 400 });
  }
  const tautanUrl = validasiUrl.tautan;

  try {
    const hasil = await prisma.$transaction(async (tx) => {
      const sebelumnya = await tx.pengumumanRuang.findUnique({
        where: { ruangId: id },
        select: { id: true, judul: true, isi: true, tautanUrl: true, aktif: true },
      });
      const pengumuman = await tx.pengumumanRuang.upsert({
        where: { ruangId: id },
        create: {
          ruangId: id,
          judul,
          isi,
          tautanUrl,
          dibuatOlehId: user.id,
        },
        update: { judul, isi, tautanUrl, aktif: true },
        select: { id: true },
      });
      await tx.auditLog.create({
        data: {
          aktorId: user.id,
          aksi: sebelumnya ? "komunitas.pengumuman.update" : "komunitas.pengumuman.create",
          entitasTipe: "PengumumanRuang",
          entitasId: pengumuman.id,
          dataSebelum: sebelumnya
            ? {
                judul: sebelumnya.judul,
                isi: sebelumnya.isi,
                tautanUrl: sebelumnya.tautanUrl,
                aktif: sebelumnya.aktif,
              }
            : undefined,
          dataSesudah: { judul, isi, tautanUrl, aktif: true },
        },
      });
      return pengumuman;
    });
    return NextResponse.json({ ok: true, id: hasil.id });
  } catch (error) {
    console.error("[komunitas/pengumuman] Gagal menyimpan:", error);
    return NextResponse.json({ error: "Gagal menyimpan pengumuman." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getActiveSessionUser();
  if (!user) return NextResponse.json({ error: "Masuk sebagai kader aktif terlebih dahulu." }, { status: 401 });
  const { id } = await params;
  const akses = await bolehKelola(id, user.id, user.permissions);
  if (!akses.ruang) return NextResponse.json({ error: "Ruang komunitas tidak ditemukan." }, { status: 404 });
  if (!akses.izin) {
    return NextResponse.json({ error: "Hanya moderator ruang yang dapat melepas pengumuman." }, { status: 403 });
  }
  if (!(await lewatRateLimit(`komunitas-pengumuman:${user.id}`, 20, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Terlalu banyak perubahan pengumuman. Coba lagi nanti." }, { status: 429 });
  }

  try {
    const hasil = await prisma.$transaction(async (tx) => {
      const pengumuman = await tx.pengumumanRuang.findUnique({
        where: { ruangId: id },
        select: { id: true, judul: true, aktif: true },
      });
      if (!pengumuman || !pengumuman.aktif) return null;
      await tx.pengumumanRuang.update({
        where: { id: pengumuman.id },
        data: { aktif: false },
      });
      await tx.auditLog.create({
        data: {
          aktorId: user.id,
          aksi: "komunitas.pengumuman.unpin",
          entitasTipe: "PengumumanRuang",
          entitasId: pengumuman.id,
          dataSebelum: { judul: pengumuman.judul, aktif: pengumuman.aktif },
          dataSesudah: { aktif: false },
        },
      });
      return pengumuman.id;
    });
    return NextResponse.json({ ok: true, dilepas: Boolean(hasil) });
  } catch (error) {
    console.error("[komunitas/pengumuman] Gagal melepas sematan:", error);
    return NextResponse.json({ error: "Gagal melepas pengumuman." }, { status: 500 });
  }
}
