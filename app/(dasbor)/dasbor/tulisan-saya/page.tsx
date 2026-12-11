import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { amanAsync } from "@/lib/kueri-aman";
import { DaftarTulisanSaya } from "@/components/dasbor/DaftarTulisanSaya";

export const metadata: Metadata = { title: "Tulisan Saya" };
export const dynamic = "force-dynamic";

export default async function HalamanTulisanSaya() {
  const user = await requirePermission("artikel.buat");

  const daftar = await amanAsync(
    () =>
      prisma.artikel.findMany({
        where: { penulisId: user.id },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          judul: true,
          slug: true,
          status: true,
          visibilitasPenulis: true,
          namaTampilanKustom: true,
          catatanRevisi: true,
          tanggalDiajukan: true,
          tanggalTerbit: true,
          updatedAt: true,
          kategori: { select: { nama: true } },
        },
      }),
    null,
  );

  if (!daftar) {
    return (
      <div className="mx-auto max-w-4xl">
        <p
          role="alert"
          className="border-2 border-gmnimerah-500 bg-gmnimerah-50 px-3 py-2 text-sm font-semibold text-gmnimerah-700"
        >
          Daftar tulisan belum dapat dimuat. Coba muat ulang halaman - tulisan
          Anda aman tersimpan di database.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-hitam-900 pb-5">
        <div>
          <h1 className="font-serif text-2xl font-extrabold text-hitam-900 md:text-3xl">
            Tulisan Saya
          </h1>
          <p className="mt-1 text-sm text-hitam-500">
            Status setiap tulisan dalam alur redaksi: draf, tinjauan, revisi,
            hingga terbit.
          </p>
        </div>
        <Link
          href="/dasbor/tulis"
          className="rounded-sm bg-gmnimerah-500 px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-widest text-white shadow-[3px_3px_0_#141414] transition-all duration-200 hover:-translate-y-0.5 hover:bg-gmnimerah-600 hover:shadow-[4px_4px_0_#141414] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-500"
        >
          + Tulis Baru
        </Link>
      </div>

      {daftar.length === 0 ? (
        <div className="mt-10 border-4 border-dashed border-hitam-200 bg-kertas-100 p-10 text-center">
          <p className="font-serif text-xl font-bold text-hitam-900">
            Belum ada tulisan.
          </p>
          <p className="mt-2 text-sm text-hitam-500">
            Mulai menulis sekarang - suara kader adalah bahan bakar perjuangan.
          </p>
          <Link
            href="/dasbor/tulis"
            className="mt-5 inline-block bg-gmnimerah-500 px-6 py-3 font-sans text-sm font-bold uppercase tracking-wide text-white transition-colors hover:bg-gmnimerah-600"
          >
            Tulis Artikel Pertama
          </Link>
        </div>
      ) : (
        <DaftarTulisanSaya daftar={daftar} />
      )}
    </div>
  );
}
