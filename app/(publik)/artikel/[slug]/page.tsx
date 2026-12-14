import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { bylineArtikel, fmtTanggal } from "@/lib/articles";
import { getSessionUser } from "@/lib/session";
import { KickerLabel } from "@/components/ui/KickerLabel";
import { KartuArtikel } from "@/components/ui/KartuArtikel";
import { BagianKomentar } from "@/components/publik/BagianKomentar";
import { SlotIklanSidebar } from "@/components/publik/SlotIklanSidebar";
import { TombolBagikan } from "@/components/publik/TombolBagikan";
import { TombolApresiasi } from "@/components/publik/TombolApresiasi";
import { SelectionShareToolbar } from "@/components/publik/SelectionShareToolbar";
import { TombolBookmark } from "@/components/publik/TombolBookmark";
import { estimasiWaktuBaca } from "@/lib/reading-time";
import { PengalamanBacaArtikel } from "@/components/publik/PengalamanBacaArtikel";
import { HeroGambarArtikel } from "@/components/publik/HeroGambarArtikel";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const artikel = await prisma.artikel.findFirst({
    where: { slug, status: "TERBIT" },
    select: { judul: true, ringkasan: true, gambarUtama: true },
  });
  if (!artikel) return { title: "Artikel Tidak Ditemukan" };
  return {
    title: artikel.judul,
    description: artikel.ringkasan ?? undefined,
    openGraph: {
      title: artikel.judul,
      description: artikel.ringkasan ?? undefined,
      type: "article",
      images: [artikel.gambarUtama ?? "/og-default"],
    },
  };
}

export default async function HalamanArtikel({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ cursor?: string }>;
}) {
  const { slug } = await params;
  const artikel = await prisma.artikel.findFirst({
    where: { slug, status: "TERBIT" },
    include: {
      kategori: true,
      penulis: { select: { namaLengkap: true, username: true, fotoProfil: true } },
      tags: { include: { tag: true } },
    },
  });
  if (!artikel) notFound();

  // Catat tayangan pembaca; kegagalan pencatatan tidak menghalangi artikel tampil.
  let jumlahDilihat = artikel.jumlahDilihat;
  try {
    const hasilTayangan = await prisma.artikel.update({
      where: { id: artikel.id },
      data: { jumlahDilihat: { increment: 1 } },
      select: { jumlahDilihat: true },
    });
    jumlahDilihat = hasilTayangan.jumlahDilihat;
  } catch {
    // Tayangan tetap bukan syarat untuk menampilkan artikel.
  }

  const byline = bylineArtikel(artikel);
  const fotoPenulis = artikel.visibilitasPenulis === "ASLI" ? artikel.penulis.fotoProfil : null;
  const inisialPenulis = byline.nama.split(/\s+/).filter(Boolean).slice(0, 2).map((kata) => kata[0]).join("").toLocaleUpperCase("id-ID");
  const kepala = await headers();
  const host = kepala.get("x-forwarded-host") ?? kepala.get("host") ?? "localhost:3000";
  const protokol = host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https";
  const urlArtikel = `${protokol}://${host}/artikel/${artikel.slug}`;

  const terkait = await prisma.artikel.findMany({
    where: { status: "TERBIT", kategoriId: artikel.kategoriId, id: { not: artikel.id } },
    orderBy: [{ disematkan: "desc" }, { tanggalTerbit: "desc" }],
    take: 3,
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
  });

  const { cursor } = await searchParams;
  const KOMENTAR_TAKE = 20;

  const [komentar, sesi] = await Promise.all([
    prisma.komentar.findMany({
      where: { artikelId: artikel.id, status: "TAMPIL" },
      orderBy: { tanggal: "desc" },
      take: KOMENTAR_TAKE + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: {
        penulis: { select: { id: true, namaLengkap: true, username: true } },
      },
    }),
    getSessionUser(),
  ]);

  const hasMore = komentar.length > KOMENTAR_TAKE;
  const komentarHalaman = hasMore ? komentar.slice(0, KOMENTAR_TAKE) : komentar;
  const nextCursor = hasMore ? komentarHalaman[KOMENTAR_TAKE - 1]?.id : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 md:py-12">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,760px)_260px] lg:justify-between">
        <article className="min-w-0">
          <PengalamanBacaArtikel
            judul={artikel.judul}
            headerContent={
              <>
            <Link
                  href={`/berita/${artikel.kategori.slug}`}
                  className="inline-block"
            >
                  <KickerLabel>{artikel.kategori.nama}</KickerLabel>
            </Link>
                <h1 className="reader-article-title mt-4 font-serif text-3xl font-extrabold leading-[1.15] text-hitam-900 md:text-5xl">
                  {artikel.judul}
                </h1>
                {artikel.ringkasan && (
                  <p className="article-dek mt-4 max-w-[62ch] font-serif text-lg leading-relaxed text-hitam-600 md:text-xl">
                    {artikel.ringkasan}
                  </p>
                )}
                <div className="reader-article-meta mt-6 flex flex-col gap-3 border-y border-hitam-200 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
                  <div className="flex min-w-0 items-center gap-3">
                    {fotoPenulis ? (
                      <Image
                        src={fotoPenulis}
                        alt=""
                        width={44}
                        height={44}
                        unoptimized
                        className="size-11 shrink-0 rounded-full border border-hitam-200 object-cover"
                      />
                    ) : (
                      <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full border border-gmnimerah-200 bg-gmnimerah-50 font-serif text-sm font-semibold text-gmnimerah-700">
                        {inisialPenulis || "IM"}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-hitam-400">Penulis</p>
                      {byline.href ? (
                        <Link href={byline.href} className="block truncate text-sm font-semibold text-hitam-800 transition-colors hover:text-gmnimerah-700 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600">
                          {byline.nama}
                        </Link>
                      ) : (
                        <span className="block truncate text-sm font-semibold text-hitam-800">{byline.nama}</span>
                      )}
                      {artikel.visibilitasPenulis === "SAMARAN" && (
                        <span className="text-xs text-gmnimerah-600">Nama disamarkan</span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pl-14 text-xs text-hitam-500 sm:justify-end sm:pl-0">
                    {artikel.tanggalTerbit && (
                      <time dateTime={artikel.tanggalTerbit.toISOString()}>
                        Terbit {fmtTanggal(artikel.tanggalTerbit)}
                      </time>
                    )}
                    <span aria-hidden="true" className="text-hitam-300">·</span>
                    <span>{estimasiWaktuBaca(artikel.konten)} menit baca</span>
                    <span aria-hidden="true" className="text-hitam-300">·</span>
                    <span aria-label={`${jumlahDilihat.toLocaleString("id-ID")} tayangan`}>
                      {jumlahDilihat.toLocaleString("id-ID")} tayangan
                    </span>
                  </div>
                </div>
                {artikel.gambarUtama && (
                  <div className="mt-6 mb-8">
                    <HeroGambarArtikel src={artikel.gambarUtama} judul={artikel.judul} preload />
                  </div>
                )}
              </>
            }
            actionsContent={
              <div className="article-actions mt-6" role="group" aria-label="Aksi artikel">
                <TombolApresiasi artikelId={artikel.id} />
                <TombolBookmark artikelId={artikel.id} login={Boolean(sesi)} />
                <TombolBagikan
                  judul={artikel.judul}
                  ringkasan={artikel.ringkasan}
                  kategori={artikel.kategori.nama}
                  penulis={byline.nama}
                  gambar={artikel.gambarUtama}
                  url={urlArtikel}
                />
              </div>
            }
          >
            <div
              className="konten-artikel mt-8"
              dangerouslySetInnerHTML={{ __html: artikel.konten }}
            />
          </PengalamanBacaArtikel>

      <SelectionShareToolbar judul={artikel.judul} penulis={byline.nama} url={urlArtikel} />

      {artikel.tags.length > 0 && (
        <footer className="mt-10 border-t-2 border-hitam-100 pt-4">
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-500">
            Tag
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {artikel.tags.map((t) => (
              <Link
                key={t.tagId}
                href={`/tag/${t.tag.slug}`}
                className="border border-hitam-300 bg-kertas-100 px-2 py-1 font-mono text-[11px] uppercase tracking-wide text-hitam-600 transition-colors hover:border-gmnimerah-500 hover:text-gmnimerah-600"
              >
                {t.tag.nama}
              </Link>
            ))}
          </div>
        </footer>
      )}

      <BagianKomentar
        slug={artikel.slug}
        jumlah={artikel.jumlahKomentar}
        komentar={komentarHalaman}
        login={Boolean(sesi)}
        namaUser={sesi?.name ?? ""}
        userId={sesi?.id ?? null}
        nextCursor={nextCursor}
        hasMore={hasMore}
      />

      {terkait.length > 0 && (
        <section className="mt-14">
          <KickerLabel>Bacaan Terkait</KickerLabel>
          <div className="mt-4 grid gap-6 md:grid-cols-3">
            {terkait.map((a) => (
              <KartuArtikel
                key={a.id}
                varian="kompak"
                judul={a.judul}
                kategori={{ nama: a.kategori.nama, slug: a.kategori.slug }}
                tanggal={fmtTanggal(a.tanggalTerbit)}
                penulis={bylineArtikel(a).nama}
                slug={a.slug}
              />
            ))}
          </div>
        </section>
      )}
        </article>
        <div className="hidden lg:block">
          <div className="sticky top-4">
            <SlotIklanSidebar />
          </div>
        </div>
      </div>
    </div>
  );
}
