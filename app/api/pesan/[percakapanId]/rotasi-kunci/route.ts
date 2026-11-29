import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import {
  importPublicKeyB64,
  wrapKunci,
  generateAesKey,
} from "@/lib/enkripsi";

/** POST /api/pesan/[percakapanId]/rotasi-kunci — rotasi kunci simetri
 * (forward secrecy). Hasilkan kunci AES baru, wrap dengan kunci publik RSA
 * setiap anggota, simpan sebagai versi baru di KunciPercakapan.
 * Kunci lama dipertahankan untuk dekripsi pesan lama.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ percakapanId: string }> },
) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Harus masuk." }, { status: 401 });
  }

  const { percakapanId } = await params;

  const anggota = await prisma.anggotaPercakapan.findUnique({
    where: { percakapanId_userId: { percakapanId, userId: user.id } },
  });
  if (!anggota) {
    return NextResponse.json(
      { error: "Percakapan tidak ditemukan." },
      { status: 404 },
    );
  }

  // Ambil versi tertinggi saat ini untuk tiap anggota.
  const kunciLama = await prisma.kunciPercakapan.findMany({
    where: { percakapanId },
    select: { userId: true, versi: true },
  });
  const versiTertinggi = Math.max(
    ...kunciLama.map((k) => k.versi),
    0,
  );
  const versiBaru = versiTertinggi + 1;

  // Ambil kunci publik RSA kedua anggota.
  const percakapan = await prisma.percakapan.findUnique({
    where: { id: percakapanId },
    include: {
      anggota: {
        include: {
          user: {
            select: {
              id: true,
              namaLengkap: true,
              publikKunciEnkripsi: true,
            },
          },
        },
      },
    },
  });
  if (!percakapan) {
    return NextResponse.json(
      { error: "Percakapan tidak ditemukan." },
      { status: 404 },
    );
  }

  const daftarUser = percakapan.anggota.map((a) => a.user);
  const publikMap = Object.fromEntries(
    daftarUser.map((u) => [u.id, u.publikKunciEnkripsi]),
  );

  // Jika salah satu belum punya kunci publik, gagal.
  for (const u of daftarUser) {
    if (!publikMap[u.id]) {
      return NextResponse.json(
        { error: `Kader ${u.namaLengkap} belum aktifkan kunci E2EE.` },
        { status: 400 },
      );
    }
  }

  // Hasilkan kunci AES baru, wrap untuk setiap anggota.
  const kunciAes = await generateAesKey();

  await Promise.all(
    daftarUser.map(async (u) => {
      const pubKey = await importPublicKeyB64(publikMap[u.id]!);
      const wrapped = await wrapKunci(kunciAes, pubKey);
      return prisma.kunciPercakapan.create({
        data: {
          percakapanId,
          userId: u.id,
          kunciTerenkripsi: wrapped,
          versi: versiBaru,
        },
      });
    }),
  );

  return NextResponse.json({
    ok: true,
    versi: versiBaru,
    pesan: `Kunci rotasi ke versi ${versiBaru}. Kunci lama dipertahankan untuk pesan lama.`,
  });
}