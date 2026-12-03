import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { lewatRateLimit } from "@/lib/rate-limit";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; acaraId: string }> },
) {
  const user = await getActiveSessionUser();
  if (!user) return NextResponse.json({ error: "Masuk sebagai kader aktif terlebih dahulu." }, { status: 401 });
  const { id, acaraId } = await params;
  if (!(await lewatRateLimit(`komunitas-acara-ubah:${user.id}`, 20, 24 * 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Terlalu banyak perubahan acara. Coba lagi nanti." }, { status: 429 });
  }

  let isi: unknown;
  try {
    isi = await request.json();
  } catch {
    return NextResponse.json({ error: "Isi permintaan tidak valid." }, { status: 400 });
  }
  if (
    typeof isi !== "object" ||
    isi === null ||
    Array.isArray(isi) ||
    !("aksi" in isi) ||
    isi.aksi !== "BATALKAN"
  ) {
    return NextResponse.json({ error: "Aksi acara tidak valid." }, { status: 400 });
  }

  const acara = await prisma.acaraKomunitas.findFirst({
    where: { id: acaraId, ruangId: id },
    select: {
      id: true,
      judul: true,
      status: true,
      mulaiAt: true,
      ruang: { select: { aktif: true, moderatorId: true } },
    },
  });
  if (!acara) return NextResponse.json({ error: "Acara tidak ditemukan." }, { status: 404 });
  if (acara.ruang.moderatorId !== user.id && !user.permissions.includes("komunitas.kelola")) {
    return NextResponse.json({ error: "Hanya moderator ruang yang dapat mengubah acara." }, { status: 403 });
  }
  if (acara.status === "DIBATALKAN") {
    return NextResponse.json({ ok: true, dibatalkan: true });
  }
  if (!acara.ruang.aktif || acara.mulaiAt <= new Date()) {
    return NextResponse.json({ error: "Acara yang sudah dimulai atau ruang yang ditutup tidak dapat diubah." }, { status: 400 });
  }

  try {
    await prisma.$transaction([
      prisma.acaraKomunitas.update({
        where: { id: acaraId },
        data: { status: "DIBATALKAN" },
      }),
      prisma.auditLog.create({
        data: {
          aktorId: user.id,
          aksi: "komunitas.acara.cancel",
          entitasTipe: "AcaraKomunitas",
          entitasId: acaraId,
          dataSebelum: { status: acara.status },
          dataSesudah: { status: "DIBATALKAN", judul: acara.judul },
        },
      }),
    ]);
    return NextResponse.json({ ok: true, dibatalkan: true });
  } catch (error) {
    console.error("[komunitas/acara] Gagal membatalkan acara:", error);
    return NextResponse.json({ error: "Gagal membatalkan acara." }, { status: 500 });
  }
}
