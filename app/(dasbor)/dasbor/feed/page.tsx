import type { Metadata } from "next";
import { requirePermission } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  SuaraKader,
  type SuaraKaderAktivitas,
  type SuaraKaderPost,
} from "@/components/dasbor/SuaraKader";
import { ambilIdKaderTerblokir } from "@/lib/blokir";
import { bylineArtikel } from "@/lib/articles";

async function denganFallback<T>(nama: string, ambil: () => Promise<T>, fallback: T, saatGagal?: () => void): Promise<T> {
  try {
    return await ambil();
  } catch (error) {
    console.error(`[dasbor/feed] Gagal memuat ${nama}:`, error);
    saatGagal?.();
    return fallback;
  }
}

export const metadata: Metadata = { title: "Feed Kader" };
export const dynamic = "force-dynamic";

export default async function FeedKaderPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[]; batch?: string | string[]; jenis?: string | string[]; post?: string | string[] }>;
}) {
  const user = await requirePermission("artikel.buat");
  const params = await searchParams;
  const idTerblokir = await denganFallback(
    "pengaturan blokir",
    () => ambilIdKaderTerblokir(user.id),
    [] as string[],
  );
  const tab = (Array.isArray(params.tab) ? params.tab[0] : params.tab) === "mengikuti"
    ? "mengikuti"
    : "terbaru";
  const batchRaw = Number(Array.isArray(params.batch) ? params.batch[0] : params.batch ?? 1);
  const batch = Number.isInteger(batchRaw) ? Math.min(Math.max(batchRaw, 1), 6) : 1;
  const jenisRaw = Array.isArray(params.jenis) ? params.jenis[0] : params.jenis;
  const jenisAwal = ["suara", "artikel", "diskusi", "agenda"].includes(jenisRaw ?? "") ? jenisRaw as "suara" | "artikel" | "diskusi" | "agenda" : "semua";
  const postIdSorotan = Array.isArray(params.post) ? params.post[0] : params.post;
  const batasSuara = batch * 30;
  const batasArtikel = batch * 12;
  const batasDiskusi = batch * 8;
  const batasAgenda = batch * 8;
  const following = tab === "mengikuti"
    ? await denganFallback("kader yang diikuti", () => prisma.follower.findMany({
        where: { pengikutId: user.id },
        select: { diikutiId: true },
      }), [] as { diikutiId: string }[])
    : [];
  const penulisDiikuti = following.map((item) => item.diikutiId);
  const sekarang = new Date();
  const batasAcara = new Date(sekarang.getTime() + 30 * 24 * 60 * 60 * 1000);
  const hasilSuara = await prisma.postinganKader.findMany({
      where: {
        status: "TERBIT",
        penulis: {
          statusAkun: "AKTIF",
          OR: [{ profilTersembunyi: false }, { id: user.id }],
          id: {
            notIn: idTerblokir,
            ...(tab === "mengikuti" ? { in: penulisDiikuti } : {}),
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: batasSuara + 1,
      select: {
        id: true,
        isi: true,
        gambarUrl: true,
        createdAt: true,
        penulis: {
          select: {
            username: true,
            namaLengkap: true,
            fotoProfil: true,
            daerahAsal: true,
          },
        },
        _count: { select: { reaksi: true, komentar: true } },
      },
    }).then((posts) => ({ posts, gagal: false })).catch((error) => {
      console.error("[dasbor/feed] Gagal memuat suara kader:", error);
      return { posts: [], gagal: true };
    });
  const gagalMemuatSuara = hasilSuara.gagal;
  const posts = hasilSuara.posts.slice(0, batasSuara);
  if (postIdSorotan && !posts.some((post) => post.id === postIdSorotan)) {
    const postSorotan = await prisma.postinganKader.findFirst({
      where: {
        id: postIdSorotan,
        status: "TERBIT",
        penulis: {
          statusAkun: "AKTIF",
          OR: [{ profilTersembunyi: false }, { id: user.id }],
          id: { notIn: idTerblokir },
        },
      },
      select: {
        id: true,
        isi: true,
        gambarUrl: true,
        createdAt: true,
        penulis: { select: { username: true, namaLengkap: true, fotoProfil: true, daerahAsal: true } },
        _count: { select: { reaksi: true, komentar: true } },
      },
    });
    if (postSorotan) posts.push(postSorotan);
  }
  const suaraAdaLagi = hasilSuara.posts.length > batasSuara;
  const [artikelSemua, promptSemua, acaraSemua] = await Promise.all([
    denganFallback("artikel terbaru", () => prisma.artikel.findMany({
      where: {
        status: "TERBIT",
        tanggalTerbit: { not: null },
        ...(tab === "mengikuti" ? {
          penulisId: { in: penulisDiikuti },
          visibilitasPenulis: "ASLI",
          penulis: { statusAkun: "AKTIF", profilTersembunyi: false },
        } : {}),
      },
      orderBy: { tanggalTerbit: "desc" },
      take: batasArtikel + 1,
      select: {
        id: true,
        judul: true,
        slug: true,
        ringkasan: true,
        visibilitasPenulis: true,
        namaTampilanKustom: true,
        tanggalTerbit: true,
        kategori: { select: { nama: true } },
        penulis: { select: { namaLengkap: true, username: true } },
      },
    }), []),
    denganFallback("prompt komunitas", () => prisma.promptKomunitas.findMany({
      where: {
        tutupAt: { gt: sekarang },
        ruang: {
          is: {
            aktif: true,
            anggota: { some: { userId: user.id } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: batasDiskusi + 1,
      select: {
        id: true,
        ruangId: true,
        pertanyaan: true,
        tutupAt: true,
        createdAt: true,
        ruang: { select: { nama: true } },
      },
    }), []),
    denganFallback("agenda komunitas", () => prisma.acaraKomunitas.findMany({
      where: {
        status: "TERJADWAL",
        mulaiAt: { gte: sekarang, lte: batasAcara },
        ruang: {
          is: {
            aktif: true,
            anggota: { some: { userId: user.id } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: batasAgenda + 1,
      select: {
        id: true,
        ruangId: true,
        judul: true,
        deskripsi: true,
        lokasi: true,
        mulaiAt: true,
        createdAt: true,
        ruang: { select: { nama: true } },
        _count: { select: { rsvp: true } },
      },
    }), []),
  ]);
  const artikelAdaLagi = artikelSemua.length > batasArtikel;
  const promptAdaLagi = promptSemua.length > batasDiskusi;
  const acaraAdaLagi = acaraSemua.length > batasAgenda;
  const artikel = artikelSemua.slice(0, batasArtikel);
  const prompt = promptSemua.slice(0, batasDiskusi);
  const acara = acaraSemua.slice(0, batasAgenda);
  const reactions = await denganFallback("apresiasi suara kader", () => prisma.reaksiPostingan.findMany({
    where: {
      userId: user.id,
      postinganId: { in: posts.map((post) => post.id) },
    },
    select: { postinganId: true },
  }), []);
  const reacted = new Set(reactions.map((reaction) => reaction.postinganId));
  const data: SuaraKaderPost[] = posts.map((post) => ({
    ...post,
    createdAt: post.createdAt.toISOString(),
    reaksiSaya: reacted.has(post.id),
  }));
  const aktivitas: SuaraKaderAktivitas[] = [
    ...artikel.map((item) => ({
      jenis: "artikel" as const,
      id: item.id,
      createdAt: (item.tanggalTerbit ?? sekarang).toISOString(),
      href: `/artikel/${item.slug}`,
      judul: item.judul,
      ringkasan: item.ringkasan,
      kategori: item.kategori.nama,
      penulis: bylineArtikel(item).nama,
    })),
    ...prompt.map((item) => ({
      jenis: "prompt" as const,
      id: item.id,
      createdAt: item.createdAt.toISOString(),
      href: `/dasbor/komunitas/${item.ruangId}`,
      pertanyaan: item.pertanyaan,
      namaRuang: item.ruang.nama,
      tutupAt: item.tutupAt.toISOString(),
    })),
    ...acara.map((item) => ({
      jenis: "acara" as const,
      id: item.id,
      createdAt: item.createdAt.toISOString(),
      href: `/dasbor/komunitas/${item.ruangId}`,
      judul: item.judul,
      deskripsi: item.deskripsi,
      lokasi: item.lokasi,
      mulaiAt: item.mulaiAt.toISOString(),
      namaRuang: item.ruang.nama,
      jumlahRsvp: item._count.rsvp,
    })),
  ];

  return (
    <div className="mx-auto max-w-3xl">
      <div className="feed-page-heading relative mb-6 overflow-hidden rounded-2xl border border-hitam-100 bg-white px-5 py-6 shadow-sm sm:px-8 sm:py-8">
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 bg-gmnimerah-500" />
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-gmnimerah-700 sm:text-[11px]">
          Ruang gagasan dan kegiatan
        </p>
        <h1 className="mt-2 font-serif text-4xl font-extrabold leading-none tracking-tight text-hitam-900 sm:text-5xl">
          Feed Kader
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-hitam-600 sm:text-base sm:leading-7">
          {tab === "mengikuti"
            ? "Suara dan artikel dari kader yang kamu ikuti, serta diskusi dan agenda dari ruang komunitasmu."
            : "Temukan suara kader, artikel terbaru, diskusi, dan agenda dari ruang yang kamu ikuti."}
        </p>
      </div>
      <nav
        aria-label="Urutan feed kader"
        className="feed-order-tabs mb-6 flex gap-1 border-b border-hitam-200"
      >
        {[
          { key: "terbaru", label: "Terbaru" },
          { key: "mengikuti", label: "Mengikuti" },
        ].map((item) => (
          <Link
            key={item.key}
            href={`/dasbor/feed${item.key === "terbaru" ? "" : "?tab=mengikuti"}`}
            aria-current={tab === item.key ? "page" : undefined}
            className={`rounded-t-lg border-b-2 px-4 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.16em] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600 sm:px-5 sm:text-[11px] ${
              tab === item.key
                ? "border-gmnimerah-500 text-hitam-900"
                : "border-transparent text-hitam-500 hover:text-hitam-900"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <SuaraKader awal={data} aktivitas={aktivitas} mengikuti={tab === "mengikuti"} gagalMemuat={gagalMemuatSuara} batch={batch} tab={tab} jenisAwal={jenisAwal} adaLagi={batch < 6 && (suaraAdaLagi || artikelAdaLagi || promptAdaLagi || acaraAdaLagi)} />
    </div>
  );
}
