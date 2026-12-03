import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { bolehKelolaKomunitas } from "@/lib/akses-komunitas";

function teks(value: unknown): string | null {
  return typeof value === "string" ? value.trim() : null;
}

export async function POST(request: Request) {
  const user = await getActiveSessionUser();
  if (!user) return NextResponse.json({ error: "Harus masuk terlebih dahulu." }, { status: 401 });
  if (!bolehKelolaKomunitas(user)) {
    return NextResponse.json({ error: "Izin komunitas.kelola diperlukan." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Isi permintaan tidak valid." }, { status: 400 });
  }

  const nama = teks(body.nama);
  const deskripsi = teks(body.deskripsi);
  const aturan = teks(body.aturan);
  const tagId = teks(body.tagId);
  const moderatorId = teks(body.moderatorId);
  if (!nama || nama.length < 3 || nama.length > 80) {
    return NextResponse.json({ error: "Nama ruang harus 3–80 karakter." }, { status: 400 });
  }
  if (!deskripsi || deskripsi.length < 20 || deskripsi.length > 500) {
    return NextResponse.json({ error: "Deskripsi ruang harus 20–500 karakter." }, { status: 400 });
  }
  if (!aturan || aturan.length < 10 || aturan.length > 1000) {
    return NextResponse.json({ error: "Aturan ruang harus 10–1.000 karakter." }, { status: 400 });
  }
  if (!tagId || !moderatorId) {
    return NextResponse.json({ error: "Pilih tag isu dan moderator ruang." }, { status: 400 });
  }

  const [tag, moderator, ruangAda] = await Promise.all([
    prisma.tag.findUnique({ where: { id: tagId }, select: { id: true } }),
    prisma.user.findFirst({
      where: {
        id: moderatorId,
        statusAkun: "AKTIF",
        role: { permissions: { some: { permission: { kode: "artikel.buat" } } } },
      },
      select: { id: true },
    }),
    prisma.ruangKomunitas.findUnique({ where: { tagId }, select: { id: true } }),
  ]);
  if (!tag) return NextResponse.json({ error: "Tag isu tidak ditemukan." }, { status: 400 });
  if (!moderator) {
    return NextResponse.json({ error: "Moderator harus merupakan akun kader aktif." }, { status: 400 });
  }
  if (ruangAda) {
    return NextResponse.json({ error: "Tag ini sudah memiliki ruang komunitas." }, { status: 409 });
  }

  try {
    const ruang = await prisma.$transaction(async (tx) => {
      const dibuat = await tx.ruangKomunitas.create({
        data: { nama, deskripsi, aturan, tagId, moderatorId, dibuatOlehId: user.id },
        select: { id: true, nama: true },
      });
      await tx.auditLog.create({
        data: {
          aktorId: user.id,
          aksi: "komunitas.create",
          entitasTipe: "RuangKomunitas",
          entitasId: dibuat.id,
          dataSesudah: { nama, tagId, moderatorId },
        },
      });
      return dibuat;
    });
    return NextResponse.json({ ok: true, ruang }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "Tag ini sudah memiliki ruang komunitas." }, { status: 409 });
    }
    console.error("[admin/komunitas] Gagal membuat ruang:", error);
    return NextResponse.json({ error: "Gagal membuat ruang komunitas." }, { status: 500 });
  }
}
