import type { Metadata } from "next";
import { requirePermission } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { RuangObrolan } from "@/components/dasbor/pesan/RuangObrolan";
import { apakahSalingDiblokir } from "@/lib/blokir";

export const metadata: Metadata = { title: "Pesan" };
export const dynamic = "force-dynamic";

/**
 * DM antar kader - /dasbor/pesan (blueprint 8.5).
 * Prefetch daftar room di server, interaksi + polling di client.
 */
export default async function HalamanPesan({
  searchParams,
}: {
  searchParams: Promise<{ dengan?: string }>;
}) {
  const user = await requirePermission("pesan.kirim");
  const { dengan } = await searchParams;

  let keanggotaan;
  try {
    keanggotaan = await prisma.anggotaPercakapan.findMany({
      where: { userId: user.id },
      orderBy: { percakapan: { pesanTerakhirAt: "desc" } },
      take: 50,
      include: {
        percakapan: {
          include: {
            anggota: {
              where: { userId: { not: user.id } },
              include: {
                user: {
                  select: {
                    id: true,
                    namaLengkap: true,
                    username: true,
                    fotoProfil: true,
                    statusAkun: true,
                    publikKunciEnkripsi: true,
                  },
                },
              },
            },
            pesan: {
              orderBy: { tanggal: "desc" },
              take: 1,
              select: {
                id: true,
                isi: true,
                tanggal: true,
                pengirimId: true,
              },
            },
          },
        },
      },
    });
  } catch (error) {
    console.error("[pesan] gagal memuat daftar awal", error);
    return <PesanGagalMemuat />;
  }

  let awal;
  try {
    awal = await Promise.all(
      keanggotaan.map(async (a) => {
        const lawan = a.percakapan.anggota[0]?.user ?? null;
        const terakhir = a.percakapan.pesan[0] ?? null;
        const acuan = a.terakhirDibacaAt ?? a.tanggalBergabung;
        const belumDibaca = terakhir
          ? await prisma.pesan.count({
              where: {
                percakapanId: a.percakapanId,
                tanggal: { gt: acuan },
                pengirimId: { not: user.id },
              },
            })
          : 0;
        return {
          id: a.percakapanId,
          pesanTerakhirAt: a.percakapan.pesanTerakhirAt?.toISOString() ?? null,
          lawan,
          pesanTerakhir: terakhir
            ? {
                isi: terakhir.isi,
                tanggal: terakhir.tanggal.toISOString(),
                pengirimId: terakhir.pengirimId,
              }
            : null,
          belumDibaca,
          diblokir: lawan
            ? await apakahSalingDiblokir(user.id, lawan.id)
            : false,
      };
      }),
    );
  } catch (error) {
    console.error("[pesan] gagal menyusun daftar awal", error);
    return <PesanGagalMemuat />;
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="border-b-2 border-hitam-900 pb-3">
        <h1 className="font-serif text-2xl font-extrabold text-hitam-900 md:text-3xl">
          Pesan Kader
        </h1>
        <p className="mt-1 text-sm text-hitam-500">
          Obrolan langsung 1-on-1 antar kader - privat, bukan untuk publik.
        </p>
      </div>
      <div className="mt-6">
        <RuangObrolan userId={user.id} awal={awal} denganUsername={dengan} />
      </div>
    </div>
  );
}

function PesanGagalMemuat() {
  return (
    <div className="mx-auto max-w-5xl">
      <div className="border-b-2 border-hitam-900 pb-3">
        <h1 className="font-serif text-2xl font-extrabold text-hitam-900 md:text-3xl">
          Pesan Kader
        </h1>
        <p className="mt-1 text-sm text-hitam-500">
          Obrolan langsung 1-on-1 antar kader - privat, bukan untuk publik.
        </p>
      </div>
      <div className="mt-6 border-2 border-gmnimerah-500 bg-gmnimerah-50 p-4">
        <p role="alert" className="text-sm font-semibold text-gmnimerah-700">
          Daftar pesan belum dapat dimuat. Coba muat ulang halaman atau tunggu sebentar.
        </p>
        <a
          href="/dasbor/pesan"
          className="mt-3 inline-block border-2 border-hitam-900 bg-white px-3 py-2 text-sm font-bold text-hitam-900 hover:bg-hitam-900 hover:text-white"
        >
          Coba lagi
        </a>
      </div>
    </div>
  );
}
