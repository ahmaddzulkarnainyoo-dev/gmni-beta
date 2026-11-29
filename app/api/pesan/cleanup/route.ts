import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";

/** POST /api/pesan/cleanup — hapus pesan yang sudah melewati disappearAt
 * (disappearing messages). Dipakai oleh cron / server secara berkala.
 * Hanya pemanggil yang terautentikasi (bisa dibatasi admin di depan).
 */
export async function POST() {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Harus masuk." }, { status: 401 });
  }

  const sekarang = new Date();

  const hasil = await prisma.pesan.deleteMany({
    where: {
      disappearAt: { lt: sekarang },
      status: { not: "DIHAPUS" },
    },
  });

  // Catat ke audit log
  await prisma.auditLogPesan.create({
    data: {
      userId: user.id,
      aksi: "HAPUS_DISAPPEARING",
      detail: JSON.stringify({ jumlah: hasil.count, waktu: sekarang.toISOString() }),
    },
  });

  return NextResponse.json({ ok: true, dihapus: hasil.count });
}