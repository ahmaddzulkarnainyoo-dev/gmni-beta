import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { validasiAksesCron } from "@/lib/cron-auth";

async function bersihkanPesanKedaluwarsa(sekarang: Date) {
  const [pesan, percakapan] = await prisma.$transaction([
    prisma.pesan.deleteMany({
      where: {
        disappearAt: { lte: sekarang },
        status: { not: "DIHAPUS" },
      },
    }),
    prisma.percakapan.deleteMany({
      where: { modeBurner: true, ttlAt: { lte: sekarang } },
    }),
  ]);
  return { pesan: pesan.count, percakapan: percakapan.count };
}

/** Vercel Cron invokes GET; fail closed unless CRON_SECRET is configured. */
export async function GET(request: Request) {
  if (!validasiAksesCron(request)) {
    return NextResponse.json({ error: "Akses cron ditolak." }, { status: 403 });
  }
  try {
    return NextResponse.json({ ok: true, ...(await bersihkanPesanKedaluwarsa(new Date())) });
  } catch (error) {
    console.error("[pesan] pembersihan berkala gagal", error);
    return NextResponse.json({ error: "Pembersihan pesan gagal." }, { status: 500 });
  }
}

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

  const hasil = await bersihkanPesanKedaluwarsa(sekarang);

  // Catat ke audit log
  await prisma.auditLogPesan.create({
    data: {
      userId: user.id,
      aksi: "HAPUS_DISAPPEARING",
      detail: JSON.stringify({ ...hasil, waktu: sekarang.toISOString() }),
    },
  });

  return NextResponse.json({ ok: true, dihapus: hasil.pesan, percakapanDihapus: hasil.percakapan });
}
