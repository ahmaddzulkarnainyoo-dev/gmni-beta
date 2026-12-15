import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { PILIH_ARTIKEL_PUBLIK, bylineArtikel, fmtTanggal } from "@/lib/articles";
import { LABEL_BADGE, evaluasiBadgeKader, ambilKatalogBadge } from "@/lib/gamifikasi";
import { KartuArtikel } from "@/components/ui/KartuArtikel";
import { KickerLabel } from "@/components/ui/KickerLabel";
import { TombolIkuti } from "@/components/publik/TombolIkuti";
import { TombolBlokir } from "@/components/publik/TombolBlokir";
import { apakahSalingDiblokir } from "@/lib/blokir";

export const dynamic = "force-dynamic";

type ParamsProfil = { username: string };

async function denganFallbackProfil<T>(
  bagian: string,
  ambil: () => Promise<T>,
  fallback: T,
): Promise<T> {
  try {
    return await ambil();
  } catch (error) {
    console.error(`[profil] Gagal memuat ${bagian}:`, error);
    return fallback;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<ParamsProfil>;
}): Promise<Metadata> {
  const { username } = await params;
  const profil = await prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      namaLengkap: true,
      bio: true,
      profilTersembunyi: true,
      statusAkun: true,
    },
  });
  // Nonaktif/tak ada → judul generik (detail ditangani notFound di halaman).
  if (!profil || profil.statusAkun !== "AKTIF") {
    return { title: "Kader Tidak Ditemukan" };
  }
  // Jangan bocorkan nama/bio lewat metadata bila profil terkunci;
  // pemilik & staf moderasi tetap melihat penuh.
  const sesi = await getSessionUser();
  if (sesi && sesi.id !== profil.id) {
    try {
      if (await apakahSalingDiblokir(sesi.id, profil.id)) {
        return { title: "Profil Tidak Tersedia" };
      }
    } catch (error) {
      console.error("[profil] Gagal memeriksa blokir untuk metadata:", error);
      return { title: "Profil Tidak Tersedia" };
    }
  }
  const boleh =
    !profil.profilTersembunyi ||
    sesi?.id === profil.id ||
    sesi?.permissions.includes("komentar.moderasi") === true;
  if (!boleh) return { title: "Profil Tersembunyi" };
  return {
    title: `${profil.namaLengkap} (@${username})`,
    description: profil.bio ?? undefined,
  };
}

/**
 * Profil publik kader — /profil/[username] (blueprint 8.5).
 * Menghormati toggle `profilTersembunyi`: pengunjung publik melihat
 * state terkunci; pemilik akun & staf moderasi tetap melihat penuh.
 */
export default async function HalamanProfil({
  params,
}: {
  params: Promise<ParamsProfil>;
}) {
  const { username } = await params;

  const profil = await prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      namaLengkap: true,
      username: true,
      fotoProfil: true,
      bio: true,
      statusAkun: true,
      profilTersembunyi: true,
      tanggalBergabung: true,
      role: { select: { nama: true } },
    },
  });
  if (!profil || profil.statusAkun !== "AKTIF") notFound();

  const organisasi = (await denganFallbackProfil(
    "identitas organisasi",
    () => prisma.user.findUnique({
      where: { id: profil.id },
      select: { daerahAsal: true, cabangDpc: true, komisariat: true, cabangKomisariat: true },
    }),
    { daerahAsal: null, cabangDpc: null, komisariat: null, cabangKomisariat: null },
  )) ?? { daerahAsal: null, cabangDpc: null, komisariat: null, cabangKomisariat: null };

  // Data pelengkap profil tidak boleh membuat halaman utama gagal terbuka
  // ketika tabel/kolom opsional belum tersedia pada environment tertentu.
  const [fokusIsuPublik, fokusIsu, streak] = await Promise.all([
    denganFallbackProfil(
      "pengaturan fokus isu",
      () => prisma.user.findUnique({ where: { id: profil.id }, select: { fokusIsuPublik: true } }).then((data) => data?.fokusIsuPublik ?? false),
      false,
    ),
    denganFallbackProfil(
      "daftar fokus isu",
      () => prisma.fokusIsuKader.findMany({ where: { userId: profil.id }, select: { tag: { select: { id: true, nama: true, slug: true } } } }),
      [] as { tag: { id: string; nama: string; slug: string } }[],
    ),
    denganFallbackProfil(
      "streak kader",
      () => prisma.streakKader.findUnique({ where: { userId: profil.id }, select: { jumlahHariBeruntun: true } }),
      null,
    ),
  ]);

  const sesi = await getSessionUser();
  const pemilik = sesi?.id === profil.id;
  let dibatasiBlokir = false;
  if (sesi && !pemilik) {
    try {
      dibatasiBlokir = await apakahSalingDiblokir(sesi.id, profil.id);
    } catch (error) {
      // Gagal memeriksa blokir harus ditutup (fail-closed), bukan membocorkan profil.
      console.error("[profil] Gagal memeriksa blokir; akses ditutup:", error);
      dibatasiBlokir = true;
    }
  }
  if (dibatasiBlokir) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 md:py-14">
        <KickerLabel>Privasi Kader</KickerLabel>
        <section className="mt-6 border-2 border-hitam-900 bg-white p-8 text-center md:p-12">
          <h1 className="font-serif text-2xl font-extrabold text-hitam-900">
            Profil Tidak Tersedia
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-hitam-500">
            Profil ini tidak tersedia bagi akunmu. Kamu dapat mengelola daftar blokir dari pengaturan.
          </p>
          <Link
            href="/dasbor/pengaturan"
            className="mt-5 inline-block border-2 border-hitam-900 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-900 hover:bg-hitam-900 hover:text-white"
          >
            Buka pengaturan privasi
          </Link>
        </section>
      </div>
    );
  }
  const bisaDm =
    !!sesi &&
    sesi.id !== profil.id &&
    sesi.permissions.includes("pesan.kirim");
  const stafModerasi = sesi?.permissions.includes("komentar.moderasi") === true;
  const kunciPublik = profil.profilTersembunyi && !pemilik && !stafModerasi;

  if (kunciPublik) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 md:py-14">
        <KickerLabel>Profil Kader</KickerLabel>
        <section className="mt-6 border-2 border-hitam-900 bg-white p-8 text-center md:p-12">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden
            className="mx-auto h-12 w-12 text-hitam-400"
          >
            <rect x="4" y="10" width="16" height="10" rx="1" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3" />
          </svg>
          <h1 className="mt-4 font-serif text-2xl font-extrabold text-hitam-900 md:text-3xl">
            Profil Tersembunyi
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-hitam-500">
            Kader{" "}
            <span className="font-mono font-bold text-hitam-700">
              @{profil.username}
            </span>{" "}
            memilih menyembunyikan profilnya dari publik. Biodata dan daftar
            tulisan tidak ditampilkan.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/login"
              className="bg-hitam-900 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-gmnimerah-600"
            >
              Masuk sebagai Kader
            </Link>
            <Link
              href="/"
              className="border-2 border-hitam-900 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-900 transition-colors hover:bg-hitam-900 hover:text-white"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </section>
      </div>
    );
  }

  // Hanya artikel TERBIT dengan visibilitas ASLI yang tampil di profil —
  // artikel SAMARAN/REDAKSI dikecualikan demi anonimitas (blueprint 6.2).
  const [artikel, postingan] = await Promise.all([
    denganFallbackProfil(
      "artikel kader",
      () => prisma.artikel.findMany({
        where: { penulisId: profil.id, status: "TERBIT", visibilitasPenulis: "ASLI" },
        orderBy: [{ disematkan: "desc" }, { tanggalTerbit: "desc" }],
        take: 30,
        select: PILIH_ARTIKEL_PUBLIK,
      }),
      [],
    ),
    denganFallbackProfil(
      "suara kader",
      () => prisma.postinganKader.findMany({
        where: { penulisId: profil.id, status: "TERBIT" },
        orderBy: { createdAt: "desc" },
        take: 6,
        select: { id: true, isi: true, createdAt: true, _count: { select: { reaksi: true, komentar: true } } },
      }),
      [],
    ),
  ]);
  const aktivitasTerbaru = [
    ...postingan.map((post) => ({
      jenis: "suara" as const,
      id: post.id,
      tanggal: post.createdAt,
      isi: post.isi,
      apresiasi: post._count.reaksi,
      komentar: post._count.komentar,
      href: `/dasbor/feed?post=${encodeURIComponent(post.id)}#post-${encodeURIComponent(post.id)}`,
    })),
    ...artikel.map((item) => ({
      jenis: "artikel" as const,
      id: item.id,
      tanggal: item.tanggalTerbit ?? profil.tanggalBergabung,
      judul: item.judul,
      ringkasan: item.ringkasan,
      href: `/artikel/${item.slug}`,
    })),
  ].sort((a, b) => b.tanggal.getTime() - a.tanggal.getTime()).slice(0, 4);
  const tulisanUnggulan = artikel.find((item) => item.disematkan) ?? artikel[0] ?? null;

  // Badge publik (lazily, blueprint 8.4) — hanya untuk profil terbuka.
  await evaluasiBadgeKader(profil.id);
  const [lencana, statPengikut, statDiikuti, sudahMengikuti, katalogBadge, statArtikel, statDibaca, statKomentar] = await Promise.all([
    denganFallbackProfil("lencana", () => prisma.pencapaian.findMany({
      where: { userId: profil.id },
      orderBy: { tanggalDiperoleh: "desc" },
      take: 12,
    }), []),
    denganFallbackProfil("jumlah pengikut", () => prisma.follower.count({ where: { diikutiId: profil.id } }), 0),
    denganFallbackProfil("jumlah akun diikuti", () => prisma.follower.count({ where: { pengikutId: profil.id } }), 0),
    sesi
      ? prisma.follower
          .findUnique({
            where: { pengikutId_diikutiId: { pengikutId: sesi.id, diikutiId: profil.id } },
            select: { id: true },
          })
          .catch(() => null)
      : Promise.resolve(null),
    ambilKatalogBadge(),
    denganFallbackProfil("jumlah artikel", () => prisma.artikel.count({ where: { penulisId: profil.id, status: "TERBIT", visibilitasPenulis: "ASLI" } }), 0),
    denganFallbackProfil("jumlah pembaca", () => prisma.artikel.aggregate({ where: { penulisId: profil.id, status: "TERBIT", visibilitasPenulis: "ASLI" }, _sum: { jumlahDilihat: true } }), { _sum: { jumlahDilihat: null } }),
    denganFallbackProfil("jumlah komentar artikel", () => prisma.komentar.count({ where: { penulisId: profil.id, status: "TAMPIL" } }), 0),
  ]);
  const deskripsiBadge: Record<string, string> = {
    ARTIKEL_FIRST: "Menerbitkan tulisan kader pertama dengan identitas terbuka.",
    ARTIKEL_10: "Menerbitkan sepuluh tulisan kader dengan identitas terbuka.",
    KOMENTAR_10: "Berpartisipasi melalui sepuluh komentar yang tampil.",
    KOMENTAR_50: "Berpartisipasi melalui lima puluh komentar yang tampil.",
    STREAK_3: "Aktif berkontribusi selama tiga hari berturut-turut.",
    STREAK_7: "Aktif berkontribusi selama tujuh hari berturut-turut.",
    STREAK_30: "Aktif berkontribusi selama tiga puluh hari berturut-turut.",
    TOP_3_MINGGU: "Masuk tiga kontributor teratas pada periode mingguan ini.",
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 md:py-14">
      <KickerLabel>Profil Kader</KickerLabel>

      {profil.profilTersembunyi && pemilik && (
        <div className="mt-4 border-2 border-gmnimerah-500 bg-gmnimerah-50 px-4 py-3 text-sm font-semibold text-gmnimerah-700">
          Profil kamu sedang tersembunyi dari publik.{" "}
          <Link
            href="/dasbor/pengaturan"
            className="underline hover:text-gmnimerah-900"
          >
            Ubah di Pengaturan.
          </Link>
        </div>
      )}

      <nav aria-label="Bagian profil" className="mt-6 flex gap-2 overflow-x-auto border-b border-hitam-200 pb-3">
        <a href="#ringkasan-profil" className="shrink-0 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-600 hover:text-gmnimerah-700">Ringkasan</a>
        <a href="#catatan-pergerakan" className="shrink-0 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-600 hover:text-gmnimerah-700">Catatan</a>
        <a href="#lencana-perjuangan" className="shrink-0 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-600 hover:text-gmnimerah-700">Lencana</a>
        <a href="#tulisan-kader" className="shrink-0 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-600 hover:text-gmnimerah-700">Tulisan</a>
      </nav>

      <section id="ringkasan-profil" aria-labelledby="judul-profil-publik" className="mt-6 scroll-mt-24 overflow-hidden border-2 border-hitam-900 bg-white shadow-[5px_5px_0_0_rgba(20,20,20,0.12)]">
        <div className="h-2 bg-gmnimerah-600" />
        <div className="grid gap-6 p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_minmax(15rem,0.8fr)] md:p-8">
        <div className="flex min-w-0 flex-col gap-5 sm:flex-row">
        <div className="h-24 w-24 shrink-0 overflow-hidden border-2 border-hitam-900 bg-hitam-900 shadow-[3px_3px_0_0_rgba(20,20,20,0.16)] sm:h-32 sm:w-32 md:h-36 md:w-36">
          {profil.fotoProfil ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profil.fotoProfil} alt={`Foto ${profil.namaLengkap}`} className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full w-full place-items-center bg-hitam-900 font-serif text-5xl font-extrabold text-white/80">
              {profil.namaLengkap.slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-gmnimerah-600">
              @{profil.username}
            </span>
            <span className="border border-hitam-900 bg-kertas-200 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-700">
              {profil.role.nama}
            </span>
          </div>
          <h1 id="judul-profil-publik" className="mt-2 font-serif text-3xl font-extrabold leading-tight text-hitam-900 md:text-4xl">
            {profil.namaLengkap}
          </h1>
          {organisasi.daerahAsal && (
            <p className="mt-1 font-mono text-[12px] uppercase tracking-widest text-hitam-400">
              {organisasi.daerahAsal}
            </p>
          )}
          {(organisasi.cabangDpc || organisasi.komisariat || organisasi.cabangKomisariat) && (
            <p className="mt-1 font-mono text-[12px] uppercase tracking-widest text-hitam-400">
              {[organisasi.cabangDpc, organisasi.komisariat ?? organisasi.cabangKomisariat]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
          {fokusIsuPublik && fokusIsu.length > 0 && (
            <div className="mt-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-500">
                Fokus isu
              </p>
              <ul className="mt-2 flex flex-wrap gap-2" aria-label="Fokus isu kader">
                {fokusIsu.map(({ tag }) => (
                  <li key={tag.id}>
                    <Link
                      href={sesi?.permissions.includes("artikel.buat")
                        ? `/dasbor/komunitas?isu=${encodeURIComponent(tag.slug)}`
                        : `/cari?q=${encodeURIComponent(tag.nama)}`}
                       className="inline-flex min-h-8 items-center border border-hitam-300 bg-kertas-100 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-700 transition-colors hover:border-gmnimerah-500 hover:text-gmnimerah-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-700"
                      aria-label={`${sesi?.permissions.includes("artikel.buat") ? "Jelajahi komunitas" : "Cari"} isu ${tag.nama}`}
                    >
                      {tag.nama}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {profil.bio ? (
            <p className="mt-3 max-w-2xl whitespace-pre-line text-[15px] leading-relaxed text-hitam-700">
              {profil.bio}
            </p>
          ) : (
            <p className="mt-3 max-w-xl border-l-2 border-gmnimerah-500 pl-3 text-sm italic leading-relaxed text-hitam-500">
              {pemilik ? "Ceritakan fokus dan hal yang sedang kamu perjuangkan lewat bio profil." : "Belum ada bio yang dibagikan."}
            </p>
          )}
          <p className="mt-4 font-mono text-[11px] uppercase tracking-widest text-hitam-400">
            Bergabung {fmtTanggal(profil.tanggalBergabung)}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {pemilik && (
              <Link href="/dasbor/pengaturan#profil" className="inline-flex min-h-11 items-center bg-hitam-900 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-gmnimerah-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-700">
                Edit profil
              </Link>
            )}
            {bisaDm && (
              <Link
                href={`/dasbor/pesan?dengan=${profil.username}`}
                 className="inline-flex min-h-11 items-center bg-gmnimerah-500 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-gmnimerah-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-700"
              >
                Kirim Pesan
              </Link>
            )}
            {!pemilik && (
              <TombolIkuti
                username={profil.username}
                awalMengikuti={Boolean(sudahMengikuti)}
                login={Boolean(sesi)}
              />
            )}
            {sesi && !pemilik && (
              <TombolBlokir
                username={profil.username}
                namaLengkap={profil.namaLengkap}
              />
            )}
          </div>
          <p className="mt-3 font-mono text-[11px] uppercase tracking-widest text-hitam-400">
            <span className="font-bold text-hitam-700">{statPengikut}</span> Pengikut ·{" "}
            <span className="font-bold text-hitam-700">{statDiikuti}</span> Mengikuti
          </p>
        </div>
        </div>
        {tulisanUnggulan ? (
          <Link href={`/artikel/${tulisanUnggulan.slug}`} className="group flex min-w-0 flex-col overflow-hidden border-2 border-hitam-900 bg-kertas-100 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-700">
            {tulisanUnggulan.gambarUtama ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={tulisanUnggulan.gambarUtama} alt="" className="h-36 w-full border-b-2 border-hitam-900 object-cover sm:h-40" />
            ) : (
              <div aria-hidden className="grid h-24 place-items-center border-b-2 border-hitam-900 bg-hitam-900 font-serif text-4xl font-extrabold text-white/80">{tulisanUnggulan.kategori.nama.slice(0, 1)}</div>
            )}
            <div className="flex flex-1 flex-col p-4">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700">{tulisanUnggulan.disematkan ? "Tulisan pilihan" : "Karya terbaru"} · {tulisanUnggulan.kategori.nama}</p>
              <h2 className="mt-2 font-serif text-xl font-extrabold leading-snug text-hitam-900 group-hover:text-gmnimerah-700">{tulisanUnggulan.judul}</h2>
              {tulisanUnggulan.ringkasan && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-hitam-600">{tulisanUnggulan.ringkasan}</p>}
              <span className="mt-auto pt-4 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-700">Baca karya <span aria-hidden>→</span></span>
            </div>
          </Link>
        ) : (
          <div className="flex min-h-36 flex-col justify-center border-2 border-dashed border-hitam-300 bg-kertas-100 p-5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700">Ruang karya</p>
            <p className="mt-2 font-serif text-lg font-bold text-hitam-900">Kontribusi kader akan tampil di sini.</p>
            {pemilik && <Link href="/dasbor/tulis" className="mt-3 inline-flex min-h-10 w-fit items-center border-2 border-hitam-900 bg-white px-3 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-900 hover:bg-hitam-900 hover:text-white">Mulai menulis</Link>}
          </div>
        )}
        </div>
      </section>

      <section className="mt-5 grid grid-cols-2 gap-px overflow-hidden border-2 border-hitam-900 bg-hitam-200 sm:grid-cols-4" aria-labelledby="judul-statistik-profil">
        <h2 id="judul-statistik-profil" className="sr-only">Ringkasan kontribusi</h2>
        {[ ["Artikel terbit", statArtikel, true], ["Dibaca", statDibaca._sum.jumlahDilihat ?? 0, true], ["Komentar", statKomentar, false], ["Pengikut", statPengikut, false] ].map(([label, nilai, menujuTulisan]) => {
          const isi = (
            <dl className="bg-white p-4 sm:p-5">
              <dt className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-500">{label}</dt>
              <dd className="mt-1 font-serif text-3xl font-extrabold leading-none text-hitam-900">{nilai}</dd>
            </dl>
          );
          return menujuTulisan ? (
            <Link key={label as string} href="#tulisan-kader" className="transition-colors hover:bg-kertas-100 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gmnimerah-700" aria-label={`${label}: ${nilai}. Lihat tulisan kader`}>
              {isi}
            </Link>
          ) : <div key={label as string}>{isi}</div>;
        })}
      </section>

      <section aria-labelledby="judul-aktivitas-terbaru" className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <KickerLabel>Yang sedang dikerjakan</KickerLabel>
            <h2 id="judul-aktivitas-terbaru" className="mt-2 font-serif text-2xl font-extrabold text-hitam-900">Aktivitas terbaru</h2>
          </div>
          {aktivitasTerbaru.length > 0 && <Link href="#catatan-pergerakan" className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 underline">Lihat semua aktivitas</Link>}
        </div>
        {aktivitasTerbaru.length > 0 ? (
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {aktivitasTerbaru.map((aktivitas) => (
              <li key={`${aktivitas.jenis}-${aktivitas.id}`} className="border border-hitam-200 bg-white p-4 transition-colors hover:border-hitam-900">
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700">
                  {aktivitas.jenis === "suara" ? "Suara kader" : "Artikel"} · {fmtTanggal(aktivitas.tanggal)}
                </p>
                <Link href={aktivitas.href} className="mt-2 block font-serif text-lg font-bold leading-snug text-hitam-900 hover:text-gmnimerah-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-700">
                  {aktivitas.jenis === "suara" ? aktivitas.isi : aktivitas.judul}
                </Link>
                {aktivitas.jenis === "artikel" && aktivitas.ringkasan && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-hitam-600">{aktivitas.ringkasan}</p>}
                {aktivitas.jenis === "suara" && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-hitam-100 pt-3">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-500">
                      {aktivitas.apresiasi} apresiasi <span aria-hidden>·</span> {aktivitas.komentar} komentar
                    </p>
                    <Link href={aktivitas.href} className="inline-flex min-h-9 items-center font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 underline underline-offset-2 hover:text-gmnimerah-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-700">
                      Buka percakapan <span aria-hidden className="ml-1">→</span>
                    </Link>
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4 border-2 border-dashed border-hitam-200 bg-kertas-100 p-5">
            <p className="font-serif text-lg font-bold text-hitam-900">Belum ada aktivitas publik.</p>
            <p className="mt-1 text-sm text-hitam-600">Ruang ini akan menampilkan gagasan dan tulisan terbaru kader.</p>
            {pemilik && <div className="mt-4 flex flex-wrap gap-2"><Link href="/dasbor/feed" className="inline-flex min-h-10 items-center bg-hitam-900 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-white hover:bg-gmnimerah-700">Bagikan suara</Link><Link href="/dasbor/tulis" className="inline-flex min-h-10 items-center border-2 border-hitam-900 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-900 hover:bg-white">Tulis artikel</Link></div>}
          </div>
        )}
      </section>

      {pemilik && (
        <section aria-labelledby="judul-perjalanan-kontribusi" className="mt-6 border-2 border-hitam-900 bg-kertas-100 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700">Perjalanan kontribusi</p>
              <h2 id="judul-perjalanan-kontribusi" className="mt-1 font-serif text-xl font-extrabold text-hitam-900">Konsistensi kader</h2>
              <p className="mt-1 text-sm text-hitam-600">Kemajuan ini hanya untukmu dan tidak menjadi ukuran nilai kader lain.</p>
            </div>
             <Link href="/dasbor/pencapaian" className="inline-flex min-h-10 items-center border-2 border-hitam-900 bg-white px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-900 hover:bg-hitam-900 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-700">Lihat pencapaian</Link>
          </div>
          <div className="mt-4 flex items-end gap-3 border-t border-hitam-200 pt-4">
            <p className="font-serif text-4xl font-extrabold leading-none text-hitam-900">{streak?.jumlahHariBeruntun ?? 0}</p>
            <p className="pb-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-500">hari aktif beruntun</p>
          </div>
        </section>
      )}

      <section id="catatan-pergerakan" aria-labelledby="judul-catatan-pergerakan" className="mt-12 scroll-mt-24">
        <KickerLabel>Suara Kader</KickerLabel>
        <h2 id="judul-catatan-pergerakan" className="mt-2 font-serif text-2xl font-extrabold text-hitam-900">
          Catatan Pergerakan <span className="text-gmnimerah-600">({postingan.length})</span>
        </h2>
        {postingan.length === 0 ? (
          <div className="mt-4 border-2 border-dashed border-hitam-200 bg-kertas-100 p-6">
            <p className="font-serif text-lg font-bold text-hitam-900">Belum ada catatan pergerakan.</p>
            <p className="mt-1 text-sm text-hitam-500">Catatan singkat tentang isu dan kerja kader akan muncul di sini.</p>
            {pemilik && <Link href="/dasbor/feed" className="mt-4 inline-flex min-h-10 items-center border-2 border-hitam-900 bg-hitam-900 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-white hover:bg-gmnimerah-700">Tulis catatan pertama</Link>}
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {postingan.map((post) => (
                <article key={post.id} className="border-2 border-hitam-900 bg-white p-4">
                <p className="whitespace-pre-wrap text-sm leading-7 text-hitam-800">{post.isi}</p>
                <div className="mt-3 flex gap-4 border-t border-hitam-100 pt-2 font-mono text-[10px] uppercase tracking-widest text-hitam-400">
                  <span>{post._count.reaksi} apresiasi</span>
                  <span>{post._count.komentar} komentar</span>
                  <time>{fmtTanggal(post.createdAt)}</time>
                </div>
                <Link
                  href={`/dasbor/feed?post=${encodeURIComponent(post.id)}#post-${encodeURIComponent(post.id)}`}
                   className="mt-3 inline-flex min-h-9 items-center font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-700"
                >
                  Buka percakapan
                  <span aria-hidden className="ml-1">→</span>
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>

      <section id="lencana-perjuangan" aria-labelledby="judul-lencana-perjuangan" className="mt-12 scroll-mt-24">
        <KickerLabel>Lencana Perjuangan</KickerLabel>
        <h2 id="judul-lencana-perjuangan" className="mt-2 font-serif text-2xl font-extrabold text-hitam-900">
          Trophy Case <span className="text-gmnimerah-600">({lencana.length})</span>
        </h2>
        {lencana.length === 0 ? (
          <div className="mt-4 border-2 border-dashed border-hitam-200 bg-kertas-100 p-6">
            <p className="font-serif text-lg font-bold text-hitam-900">Belum ada lencana.</p>
            <p className="mt-1 text-sm text-hitam-500">Lencana diberikan untuk berbagai bentuk kontribusi, bukan hanya jumlah tulisan.</p>
            {pemilik && <Link href="/dasbor/pencapaian" className="mt-4 inline-flex min-h-10 items-center border-2 border-hitam-900 bg-hitam-900 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-white hover:bg-gmnimerah-700">Lihat cara mendapatkannya</Link>}
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            {lencana.map((b) => {
              const entri = katalogBadge.get(b.jenisBadge);
              const label = entri?.label ?? LABEL_BADGE[b.jenisBadge] ?? b.jenisBadge;
              const gambar = entri?.gambarUrl ?? null;
              return (
                <article key={b.id} className="flex min-w-0 items-start gap-3 border-2 border-hitam-900 bg-white p-4 shadow-[3px_3px_0_0_rgba(20,20,20,0.1)]">
                  <div aria-hidden className="grid h-12 w-12 shrink-0 place-items-center border border-hitam-900 bg-kertas-100">
                    {gambar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={gambar} alt="" className="h-full w-full object-cover" />
                    ) : <span className="font-serif text-2xl font-extrabold text-gmnimerah-600">★</span>}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-900">{label}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-hitam-600">
                      {entri?.deskripsi || deskripsiBadge[b.jenisBadge] || "Apresiasi atas kontribusi kader."}
                    </p>
                    <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-hitam-400">Diraih {fmtTanggal(b.tanggalDiperoleh)}</p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section id="tulisan-kader" aria-labelledby="judul-tulisan-kader" className="mt-12 scroll-mt-24">
        <KickerLabel>Tulisan Kader</KickerLabel>
        <h2 id="judul-tulisan-kader" className="mt-2 font-serif text-2xl font-extrabold text-hitam-900">
          Artikel Terbit <span className="text-gmnimerah-600">({artikel.length})</span>
        </h2>
        {artikel.length === 0 ? (
          <div className="mt-6 border-4 border-dashed border-hitam-200 bg-kertas-100 p-10 text-center">
            <p className="font-serif text-xl font-bold text-hitam-900">Belum ada artikel terbit.</p>
            <p className="mt-2 text-sm text-hitam-500">
              Tulisan kader yang sudah disetujui redaksi akan tampil di sini.
            </p>
            {pemilik && <Link href="/dasbor/tulis" className="mt-5 inline-flex min-h-10 items-center bg-hitam-900 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-white hover:bg-gmnimerah-700">Mulai menulis</Link>}
          </div>
        ) : (
          <div className="mt-6 grid gap-6 md:grid-cols-3">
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
        )}
      </section>
    </div>
  );
}

