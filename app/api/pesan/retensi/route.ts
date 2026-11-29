import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";

/** POST /api/pesan/retensi — hapus pesan yang sudah melewati batas retensi
 * (mis. lebih dari 365 hari) sebagai minimisasi metadata.
 * Hanya pemanggil terautentikasi (biasanya via cron job admin).
 */
export async function POST(request: Request) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Harus masuk." }, { status: 401 });
  }

  const body = (await request.json()) as {
    lebihDariHari?: number;
  };

  const batasHari = body.lebihDariHari ?? 365;
  const batasTanggal = new Date(Date.now() - batasHari * 24 * 60 * 60_000);

  const hasil = await prisma.pesan.deleteMany({
    where: {
      tanggal: { lt: batasTanggal },
      status: { not: "DIHAPUS" },
    },
  });

  return NextResponse.json({
    ok: true,
    dihapus: hasil.count,
    batasTanggal: batasTanggal.toISOString(),
  });
}