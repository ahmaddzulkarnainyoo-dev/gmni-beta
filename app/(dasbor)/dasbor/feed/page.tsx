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
  searchParams: Promise<{ tab?: string | string[] }>;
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
  const following = tab === "mengikuti"
    ? await denganFallback("kader yang diikuti", () => prisma.follower.findMany({
        where: { pengikutId: user.id },
        select: { diikutiId: true },
      }), [] as { diikutiId: string }[])
    : [];
  const penulisDiikuti = [user.id, ...following.map((item) => item.diikutiId)];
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
      take: 30,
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
  const posts = hasilSuara.posts;
  const [artikel, prompt, acara] = await Promise.all([
    denganFallback("artikel terbaru", () => prisma.artikel.findMany({
      where: { status: "TERBIT", tanggalTerbit: { not: null } },
      orderBy: { tanggalTerbit: "desc" },
      take: 12,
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
      take: 8,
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
      take: 8,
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
      <div className="mb-6 border-b-2 border-hitam-900 pb-3">
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-gmnimerah-600">
          Ruang gagasan dan kegiatan
        </p>
        <h1 className="mt-1 font-serif text-3xl font-extrabold text-hitam-900">
          Feed Kader
        </h1>
        <p className="mt-2 text-sm text-hitam-500">
          Temukan suara kader, artikel terbaru, prompt komunitas, dan agenda dari ruang yang kamu ikuti.
        </p>
      </div>
      <nav
        aria-label="Urutan feed kader"
        className="mb-5 flex border-b-2 border-hitam-900"
      >
        {[
          { key: "terbaru", label: "Terbaru" },
          { key: "mengikuti", label: "Mengikuti" },
        ].map((item) => (
          <Link
            key={item.key}
            href={`/dasbor/feed${item.key === "terbaru" ? "" : "?tab=mengikuti"}`}
            aria-current={tab === item.key ? "page" : undefined}
            className={`border-b-4 px-4 py-3 font-mono text-[11px] font-bold uppercase tracking-widest ${
              tab === item.key
                ? "border-gmnimerah-500 text-hitam-900"
                : "border-transparent text-hitam-500 hover:text-hitam-900"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <SuaraKader key={gagalMemuatSuara ? "feed-gagal" : data.map((post) => post.id).join("|")} awal={data} aktivitas={aktivitas} mengikuti={tab === "mengikuti"} gagalMemuat={gagalMemuatSuara} />
    </div>
  );
}
