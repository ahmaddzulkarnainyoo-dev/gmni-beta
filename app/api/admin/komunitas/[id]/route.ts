import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { bolehKelolaKomunitas } from "@/lib/akses-komunitas";

function teks(value: unknown): string | null {
  return typeof value === "string" ? value.trim() : null;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getActiveSessionUser();
  if (!user) return NextResponse.json({ error: "Harus masuk terlebih dahulu." }, { status: 401 });
  if (!bolehKelolaKomunitas(user)) {
    return NextResponse.json({ error: "Izin komunitas.kelola diperlukan." }, { status: 403 });
  }

  const { id } = await params;
  const sebelumnya = await prisma.ruangKomunitas.findUnique({
    where: { id },
    select: { id: true, nama: true, deskripsi: true, aturan: true, aktif: true, moderatorId: true },
  });
  if (!sebelumnya) return NextResponse.json({ error: "Ruang komunitas tidak ditemukan." }, { status: 404 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Isi permintaan tidak valid." }, { status: 400 });
  }

  const nama = teks(body.nama);
  const deskripsi = teks(body.deskripsi);
  const aturan = teks(body.aturan);
  const moderatorId = teks(body.moderatorId);
  const aktif = body.aktif;
  if (!nama || nama.length < 3 || nama.length > 80) {
    return NextResponse.json({ error: "Nama ruang harus 3–80 karakter." }, { status: 400 });
  }
  if (!deskripsi || deskripsi.length < 20 || deskripsi.length > 500) {
    return NextResponse.json({ error: "Deskripsi ruang harus 20–500 karakter." }, { status: 400 });
  }
  if (!aturan || aturan.length < 10 || aturan.length > 1000) {
    return NextResponse.json({ error: "Aturan ruang harus 10–1.000 karakter." }, { status: 400 });
  }
  if (!moderatorId || typeof aktif !== "boolean") {
    return NextResponse.json({ error: "Moderator dan status ruang harus diisi." }, { status: 400 });
  }
  const moderator = await prisma.user.findFirst({
    where: {
      id: moderatorId,
      statusAkun: "AKTIF",
      role: { permissions: { some: { permission: { kode: "artikel.buat" } } } },
    },
    select: { id: true },
  });
  if (!moderator) {
    return NextResponse.json({ error: "Moderator harus merupakan akun kader aktif." }, { status: 400 });
  }

  try {
    const ruang = await prisma.$transaction(async (tx) => {
      const hasil = await tx.ruangKomunitas.update({
        where: { id },
        data: { nama, deskripsi, aturan, moderatorId, aktif },
        select: { id: true, aktif: true },
      });
      await tx.auditLog.create({
        data: {
          aktorId: user.id,
          aksi: "komunitas.update",
          entitasTipe: "RuangKomunitas",
          entitasId: id,
          dataSebelum: {
            nama: sebelumnya.nama,
            deskripsi: sebelumnya.deskripsi,
            aturan: sebelumnya.aturan,
            aktif: sebelumnya.aktif,
            moderatorId: sebelumnya.moderatorId,
          },
          dataSesudah: { nama, deskripsi, aturan, aktif, moderatorId },
        },
      });
      return hasil;
    });
    return NextResponse.json({ ok: true, ruang });
  } catch (error) {
    console.error("[admin/komunitas] Gagal memperbarui ruang:", error);
    return NextResponse.json({ error: "Gagal memperbarui ruang komunitas." }, { status: 500 });
  }
}
