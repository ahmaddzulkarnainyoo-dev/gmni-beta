import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { amanAsync } from "@/lib/kueri-aman";
import { PILIH_ARTIKEL_PUBLIK, bylineArtikel, fmtTanggal } from "@/lib/articles";
import type { ArtikelPublik } from "@/lib/articles";
import { KartuArtikel } from "@/components/ui/KartuArtikel";
import { cn } from "@/lib/utils";
import type { Prisma } from "@prisma/client";

const BATAS_ARTIKEL = 30;
const BATAS_KADER = 20;

type Tab = "semua" | "artikel" | "akun";

/** Hasil pencarian publik: artikel TERBIT + kader aktif berprofil publik. */
export async function HasilPencarian({
  q,
  tab = "semua",
}: {
  q: string;
  tab?: Tab;
}) {
  type BarisArtikel = ArtikelPublik;
  type BarisKader = {
    id: string;
    namaLengkap: string;
    username: string;
    fotoProfil: string | null;
    bio: string | null;
    daerahAsal: string | null;
    cabangDpc: string | null;
    komisariat: string | null;
    tanggalBergabung: Date;
  };
  type HasilCari = {
    artikel: BarisArtikel[];
    kader: BarisKader[];
    totalArtikel: number;
    totalKader: number;
    gagal: boolean;
  };
  const whereArtikel: Prisma.ArtikelWhereInput = {
    status: "TERBIT",
    OR: [
      { judul: { contains: q, mode: "insensitive" } },
      { ringkasan: { contains: q, mode: "insensitive" } },
      { konten: { contains: q, mode: "insensitive" } },
      { kategori: { nama: { contains: q, mode: "insensitive" } } },
      { tags: { some: { tag: { nama: { contains: q, mode: "insensitive" } } } } },
    ],
  };
  const whereKader: Prisma.UserWhereInput = {
    statusAkun: "AKTIF",
    profilTersembunyi: false,
    OR: [
      { namaLengkap: { contains: q, mode: "insensitive" } },
      { username: { contains: q, mode: "insensitive" } },
      { bio: { contains: q, mode: "insensitive" } },
      { daerahAsal: { contains: q, mode: "insensitive" } },
      { cabangDpc: { contains: q, mode: "insensitive" } },
      { komisariat: { contains: q, mode: "insensitive" } },
    ],
  };
  const hasil: HasilCari = await amanAsync<HasilCari>(async () => {
    const [a, k, totalArtikel, totalKader] = await Promise.all([
      tab !== "akun"
        ? prisma.artikel.findMany({
            where: whereArtikel,
            orderBy: [{ disematkan: "desc" }, { tanggalTerbit: "desc" }],
            take: BATAS_ARTIKEL,
            select: PILIH_ARTIKEL_PUBLIK,
          })
        : Promise.resolve([] as BarisArtikel[]),
      tab !== "artikel"
        ? prisma.user.findMany({
            where: whereKader,
            orderBy: { namaLengkap: "asc" },
            take: BATAS_KADER,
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
          })
        : Promise.resolve([] as BarisKader[]),
      prisma.artikel.count({ where: whereArtikel }),
      prisma.user.count({ where: whereKader }),
    ]);
    return { artikel: a, kader: k, totalArtikel, totalKader, gagal: false };
  }, { artikel: [], kader: [], totalArtikel: 0, totalKader: 0, gagal: true });
  const { artikel, kader, totalArtikel, totalKader, gagal } = hasil;

  const kosong =
    tab === "artikel"
      ? totalArtikel === 0
      : tab === "akun"
        ? totalKader === 0
        : totalArtikel === 0 && totalKader === 0;
  const hrefTab = (tabTujuan: Tab) =>
    `/cari?q=${encodeURIComponent(q)}${tabTujuan === "semua" ? "" : `&tab=${tabTujuan}`}`;

  if (gagal) {
    return (
      <p
        role="alert"
        className="border-2 border-gmnimerah-500 bg-gmnimerah-50 px-4 py-3 text-sm font-semibold text-gmnimerah-700"
      >
        Pencarian gagal dimuat sementara — periksa koneksi database lalu muat
        ulang halaman.
      </p>
    );
  }

  return (
    <div className="space-y-8">
      {/* Tab filter */}
      <div
        role="tablist"
        aria-label="Jenis hasil pencarian"
        className="flex items-center gap-2 border-b border-hitam-200 pb-4"
      >
        <Link
          href={hrefTab("semua")}
          role="tab"
          aria-selected={tab === "semua"}
          className={cn(
            "px-3 py-1.5 text-sm font-semibold transition-colors",
            tab === "semua"
              ? "text-hitam-900 border-b-2 border-b-hitam-900"
              : "text-hitam-500 hover:text-hitam-900",
          )}
        >
          Semua ({totalArtikel + totalKader})
        </Link>
        <Link
          href={hrefTab("artikel")}
          role="tab"
          aria-selected={tab === "artikel"}
          className={cn(
            "px-3 py-1.5 text-sm font-semibold transition-colors",
            tab === "artikel"
              ? "text-hitam-900 border-b-2 border-b-hitam-900"
              : "text-hitam-500 hover:text-hitam-900",
          )}
        >
          Artikel ({totalArtikel})
        </Link>
        <Link
          href={hrefTab("akun")}
          role="tab"
          aria-selected={tab === "akun"}
          className={cn(
            "px-3 py-1.5 text-sm font-semibold transition-colors",
            tab === "akun"
              ? "text-hitam-900 border-b-2 border-b-hitam-900"
              : "text-hitam-500 hover:text-hitam-900",
          )}
        >
          Akun ({totalKader})
        </Link>
      </div>

      {kosong && (
        <div className="border border-hitam-200 bg-white p-8 text-center md:p-12">
          <p className="font-serif text-2xl font-bold text-hitam-900">
            Tidak ada hasil untuk “{q}”.
          </p>
          <ul className="mx-auto mt-4 max-w-md space-y-1.5 text-sm text-hitam-500">
            <li>Periksa kembali ejaan kata kunci.</li>
            <li>Gunakan kata yang lebih umum atau lebih pendek.</li>
            <li>Telusuri kanal berita atau arsip tag dari menu navigasi.</li>
          </ul>
        </div>
      )}

      {!kosong && tab !== "akun" && totalArtikel > 0 && (
        <section aria-label={`Artikel (${totalArtikel})`}>
          <h2 className="border-b-2 border-hitam-900 pb-2 font-mono text-xs font-bold uppercase tracking-widest text-hitam-600">
            Artikel ·{" "}
            {artikel.length < totalArtikel
              ? `Menampilkan ${artikel.length} dari ${totalArtikel} hasil`
              : `${totalArtikel} hasil`}
          </h2>
          <div className="mt-5 grid gap-6 md:grid-cols-3">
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
        </section>
      )}

      {!kosong && tab !== "artikel" && totalKader > 0 && (
        <section aria-label={`Akun (${totalKader})`}>
          <h2 className="border-b-2 border-hitam-900 pb-2 font-mono text-xs font-bold uppercase tracking-widest text-hitam-600">
            Akun Kader ·{" "}
            {kader.length < totalKader
              ? `Menampilkan ${kader.length} dari ${totalKader} hasil`
              : `${totalKader} hasil`}
          </h2>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {kader.map((k) => (
              <li key={k.username}>
                <Link
                  href={`/profil/${k.username}`}
                  className="flex flex-col gap-2 border border-hitam-200 bg-white rounded-xl p-3 transition-all hover:border-hitam-900 hover:shadow-[4px_4px_0_0_var(--color-hitam-900)]"
                >
                  <div className="flex items-center gap-3">
                    {k.fotoProfil ? (
                      <Image
                        src={k.fotoProfil}
                        alt=""
                        width={40}
                        height={40}
                        sizes="40px"
                        unoptimized
                        className="shrink-0 h-10 w-10 rounded-full object-cover border border-hitam-200"
                      />
                    ) : (
                      <span
                        aria-hidden
                        className="shrink-0 h-10 w-10 shrink-0 place-items-center rounded-full bg-hitam-900 font-serif text-lg font-bold text-white"
                      >
                        {k.namaLengkap.trim().charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <span className="block truncate text-sm font-bold text-hitam-900">
                        {k.namaLengkap}
                      </span>
                      <span className="block truncate font-mono text-[11px] text-hitam-500">
                        @{k.username}
                      </span>
                    </div>
                  </div>
                  {(k.cabangDpc || k.komisariat || k.daerahAsal) && (
                    <p className="text-[11px] font-mono text-hitam-500 leading-none">
                      {[k.cabangDpc, k.komisariat, k.daerahAsal]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                  {k.bio && (
                    <p className="mt-1 text-sm text-hitam-600 line-clamp-2">
                      {k.bio}
                    </p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
