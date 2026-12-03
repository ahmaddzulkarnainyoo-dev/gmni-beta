import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { amanAsync } from "@/lib/kueri-aman";
import { getActiveSessionUser } from "@/lib/session";
import { ambilIdKaderTerblokir } from "@/lib/blokir";

const BATAS = 30;

/** GET /api/cari/akun?q= — cari akun kader untuk halaman hasil pencarian. */
export async function GET(request: Request) {
  const user = await getActiveSessionUser();
  const idDikecualikan = user
    ? [user.id, ...(await ambilIdKaderTerblokir(user.id))]
    : [];
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  if (q.length < 2) {
    return NextResponse.json({ akun: [], total: 0 });
  }

  const hasil = await amanAsync(
    async () => {
      const [akun, total] = await Promise.all([
        prisma.user.findMany({
          where: {
            statusAkun: "AKTIF",
            profilTersembunyi: false,
            ...(user ? { id: { notIn: idDikecualikan } } : {}),
            OR: [
              { namaLengkap: { contains: q, mode: "insensitive" } },
              { username: { contains: q, mode: "insensitive" } },
              { bio: { contains: q, mode: "insensitive" } },
              { daerahAsal: { contains: q, mode: "insensitive" } },
              { cabangDpc: { contains: q, mode: "insensitive" } },
              { komisariat: { contains: q, mode: "insensitive" } },
            ],
          },
          orderBy: { namaLengkap: "asc" },
          take: BATAS,
          select: {
            id: true,
            namaLengkap: true,
            username: true,
            fotoProfil: true,
            bio: true,
            daerahAsal: true,
            cabangDpc: true,
            komisariat: true,
            tanggalBergabung: true,
          },
        }),
        prisma.user.count({
          where: {
            statusAkun: "AKTIF",
            profilTersembunyi: false,
            ...(user ? { id: { notIn: idDikecualikan } } : {}),
            OR: [
              { namaLengkap: { contains: q, mode: "insensitive" } },
              { username: { contains: q, mode: "insensitive" } },
              { bio: { contains: q, mode: "insensitive" } },
              { daerahAsal: { contains: q, mode: "insensitive" } },
              { cabangDpc: { contains: q, mode: "insensitive" } },
              { komisariat: { contains: q, mode: "insensitive" } },
            ],
          },
        }),
      ]);
      return { akun, total };
    },
    { akun: [], total: 0 }
  );

  return NextResponse.json(hasil);
}