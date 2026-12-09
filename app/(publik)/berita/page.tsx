import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { KartuArtikel } from "@/components/ui/KartuArtikel";
import { KickerLabel } from "@/components/ui/KickerLabel";
import { SlotIklanSidebar } from "@/components/publik/SlotIklanSidebar";
import { bylineArtikel, fmtTanggal } from "@/lib/articles";

export const metadata: Metadata = { title: "Berita" };
export const dynamic = "force-dynamic";

export default async function HalamanBerita() {
  const [kategori, artikel] = await Promise.all([
    prisma.kategori.findMany({
      orderBy: [{ isTetap: "desc" }, { nama: "asc" }],
      select: { nama: true, slug: true },
    }),
    prisma.artikel.findMany({
      where: { status: "TERBIT" },
      orderBy: [{ disematkan: "desc" }, { tanggalTerbit: "desc" }],
      take: 30,
      select: {
        id: true,
        judul: true,
        slug: true,
        ringkasan: true,
        gambarUtama: true,
        visibilitasPenulis: true,
        namaTampilanKustom: true,
        tanggalTerbit: true,
        kategori: { select: { nama: true, slug: true } },
        penulis: { select: { namaLengkap: true, username: true } },
      },
    }),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <header className="border-b-2 border-hitam-900 pb-4">
        <KickerLabel>Kanal</KickerLabel>
        <h1 className="mt-2 font-serif text-3xl font-extrabold text-hitam-900 md:text-4xl">
          Berita
        </h1>
        <nav aria-label="Pilih kanal berita" className="mt-4 flex gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {kategori.map((k) => (
            <Link
              key={k.slug}
              href={`/berita/${k.slug}`}
              className="shrink-0 rounded-full border border-hitam-200 bg-white px-3.5 py-2 font-sans text-xs font-semibold text-hitam-700 transition-colors hover:border-gmnimerah-500 hover:bg-gmnimerah-50 hover:text-gmnimerah-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600"
            >
              {k.nama}
            </Link>
          ))}
        </nav>
      </header>

      {artikel.length === 0 ? (
        <div className="mt-10 border-4 border-dashed border-hitam-200 bg-kertas-100 p-10 text-center">
          <p className="font-serif text-xl font-bold text-hitam-900">
            Belum ada terbitan.
          </p>
          <p className="mt-2 text-sm text-hitam-500">
            Tulisan kader yang sudah disetujui redaksi akan tampil di sini.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 sm:gap-5">
            {artikel.map((a) => (
              <KartuArtikel
                key={a.id}
                judul={a.judul}
                ringkasan={a.ringkasan ?? undefined}
                kategori={{ nama: a.kategori.nama, slug: a.kategori.slug }}
                tanggal={fmtTanggal(a.tanggalTerbit)}
                penulis={bylineArtikel(a).nama}
                gambar={a.gambarUtama}
                slug={a.slug}
              />
            ))}
          </div>
          <div className="hidden lg:block">
            <div className="sticky top-4">
              <SlotIklanSidebar />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
