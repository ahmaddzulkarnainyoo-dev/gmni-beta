import Link from "next/link";
import { KickerLabel } from "@/components/ui/KickerLabel";
import { WidgetAktivitas } from "@/components/dasbor/WidgetAktivitas";
import { OnboardingEngagement } from "@/components/dasbor/OnboardingEngagement";
import { requireAuthUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import {
  ambilPeringkatMingguan,
  ambilRingkasanKader,
  awalMingguBerjalan,
  evaluasiBadgeKader,
  labelPeriodeMingguan,
} from "@/lib/gamifikasi";
import { fmtTanggal } from "@/lib/articles";
import { amanAsync } from "@/lib/kueri-aman";
import { ambilIdKaderTerblokir } from "@/lib/blokir";


/** Label Indonesia untuk jenis aktivitas ledger (transparansi poin). */
function labelJenis(jenis: string): string {
  if (jenis === "ARTIKEL_TERBIT") return "Artikel terbit";
  if (jenis === "KOMENTAR_TAMPIL") return "Komentar";
  return "Harian";
}

export const dynamic = "force-dynamic";

/**
 * Dasbor kader - ringkasan gamifikasi mingguan (blueprint 8.4):
 * poin minggu ini, peringkat, streak, badge + mini board top-5.
 */
export default async function DasborPage() {
  const user = await requireAuthUser();
  await evaluasiBadgeKader(user.id);

  let onboarding = null as null | {
    bioLengkap: boolean;
    fokusIsuTerpilih: boolean;
    jumlahDiikuti: number;
    sudahBersuara: boolean;
    saran: Array<{
      username: string;
      namaLengkap: string;
      daerahAsal: string | null;
    }>;
  };
  if (user.permissions.includes("artikel.buat")) {
    try {
      const [profil, diikuti, jumlahSuara, idTerblokir] = await Promise.all([
        prisma.user.findUnique({
          where: { id: user.id },
          select: { bio: true, fokusIsu: { select: { tagId: true } } },
        }),
        prisma.follower.findMany({
          where: { pengikutId: user.id },
          select: { diikutiId: true },
        }),
        prisma.postinganKader.count({
          where: { penulisId: user.id, status: "TERBIT" },
        }),
        ambilIdKaderTerblokir(user.id),
      ]);
      const idDiikuti = diikuti.map((item) => item.diikutiId);
      const fokusTagIds = profil?.fokusIsu.map((item) => item.tagId) ?? [];
      const pengecualian = [user.id, ...idDiikuti, ...idTerblokir];
      const kandidatFokus = idDiikuti.length < 3 && fokusTagIds.length > 0
        ? await prisma.user.findMany({
            where: {
              statusAkun: "AKTIF",
              profilTersembunyi: false,
              fokusIsuPublik: true,
              fokusIsu: { some: { tagId: { in: fokusTagIds } } },
              id: { notIn: pengecualian },
            },
            orderBy: { createdAt: "desc" },
            take: 30,
            select: {
              id: true,
              username: true,
              namaLengkap: true,
              daerahAsal: true,
              fokusIsu: { select: { tagId: true } },
            },
          })
        : [];
      const fokusDinilai = kandidatFokus
        .map((kader) => ({
          ...kader,
          skor: kader.fokusIsu.filter((item) => fokusTagIds.includes(item.tagId)).length,
        }))
        .sort((a, b) => b.skor - a.skor)
        .slice(0, 3);
      const saranTambahan = idDiikuti.length < 3 && fokusDinilai.length < 3
        ? await prisma.user.findMany({
            where: {
              statusAkun: "AKTIF",
              profilTersembunyi: false,
              id: { notIn: [...pengecualian, ...fokusDinilai.map((kader) => kader.id)] },
            },
            orderBy: { createdAt: "desc" },
            take: 3 - fokusDinilai.length,
            select: {
              id: true,
              username: true,
              namaLengkap: true,
              daerahAsal: true,
            },
          })
        : [];
      const saran = [
        ...fokusDinilai.map((kader) => ({
          username: kader.username,
          namaLengkap: kader.namaLengkap,
          daerahAsal: kader.daerahAsal,
        })),
        ...saranTambahan.map((kader) => ({
          username: kader.username,
          namaLengkap: kader.namaLengkap,
          daerahAsal: kader.daerahAsal,
        })),
      ];
      onboarding = {
        bioLengkap: Boolean(profil?.bio?.trim()),
        fokusIsuTerpilih: fokusTagIds.length > 0,
        jumlahDiikuti: idDiikuti.length,
        sudahBersuara: jumlahSuara > 0,
        saran,
      };
    } catch (error) {
      console.error("[dasbor/onboarding] Gagal memuat langkah awal:", error);
    }
  }

  // Anti-crash (bukan error boundary "Mesin Cetak Macet"): kegagalan DB -
  // mis. timeout pooler Supabase - dikembalikan sebagai fallback + banner,
  // pola sama dengan halaman tulisan-saya (null = gagal, [] = memang kosong).
  type RingkasanKader = Awaited<ReturnType<typeof ambilRingkasanKader>>;
  type BarisPeringkat = Awaited<ReturnType<typeof ambilPeringkatMingguan>>;
  const RINGKASAN_KOSONG: RingkasanKader = {
    poinMingguIni: 0,
    poinMingguLalu: null,
    peringkat: null,
    streak: 0,
    jumlahBadge: 0,
    rincian: [],
    gagalTotal: false,
    tabelGamifikasiHilang: false,
  };
  const [ringkasanHasil, limaBesarHasil] = await Promise.all([
    amanAsync(() => ambilRingkasanKader(user.id), null),
    // Ambil 50 agar kartu ringkasan dapat menyorot posisi kader sendiri
    // walau belum masuk lima besar. Yang ditampilkan tetap hanya lima teratas.
    amanAsync(() => ambilPeringkatMingguan(50), null),
  ]);
  // Banner HANYA bila DB benar-benar tak terjangkau: hasil null (query
  // melempar error non-skema) atau flag gagalTotal (semua bagian gagal).
  // Data nol / tabel gamifikasi belum di-push → tampil 0, tanpa banner palsu.
  const ringkasanGagal =
    ringkasanHasil === null || ringkasanHasil.gagalTotal;
  const papanGagal = limaBesarHasil === null;
  const ringkasan: RingkasanKader = ringkasanHasil ?? RINGKASAN_KOSONG;
  const limaBesar: BarisPeringkat = limaBesarHasil ?? [];
  const limaTeratas = limaBesar.slice(0, 5);
  const poinAmbangLimaBesar = limaTeratas[4]?.totalPoin ?? limaTeratas[0]?.totalPoin ?? null;
  const selisihKeLimaBesar = poinAmbangLimaBesar === null
    ? null
    : Math.max(0, poinAmbangLimaBesar - ringkasan.poinMingguIni);
  const jumlahAktivitas = ringkasan.rincian.reduce((total, item) => total + item.jumlah, 0);
  const perubahanPoin = ringkasan.poinMingguLalu === null
    ? null
    : ringkasan.poinMingguIni - ringkasan.poinMingguLalu;
  const sapaan = user.name.trim().split(/\s+/)[0] || "Kader";

  const rincianTeks = ringkasan.rincian.length > 0
    ? ringkasan.rincian.map((r) => `${labelJenis(r.jenis)} x${r.jumlah}`).join(" - ")
    : (ringkasan.poinMingguIni > 0 ? "Poin dari periode sebelumnya" : "Belum ada aktivitas tercatat");

  const kartu: Array<{ label: string; nilai: string; sub: string; href?: string }> = [
    {
      label: "Aktivitas",
      nilai: ringkasanGagal ? "—" : String(jumlahAktivitas),
      sub: ringkasanGagal
        ? "Data pekan ini belum tersedia"
        : jumlahAktivitas > 0
          ? "Kontribusi yang tercatat pekan ini"
          : "Satu kontribusi bermakna bisa jadi awal",
    },
    {
      label: "Streak Aktif",
      nilai: ringkasanGagal ? "—" : ringkasan.streak > 0 ? `${ringkasan.streak} hari` : "-",
      sub: ringkasan.streak >= 30
        ? "Konsistensi luar biasa—jaga ritmemu"
        : ringkasan.streak >= 7
          ? "Satu langkah bermakna setiap hari aktif"
          : "Ritme tumbuh dari kontribusi yang bermakna",
    },
    {
      label: "Lencana",
      nilai: ringkasanGagal ? "—" : String(ringkasan.jumlahBadge),
      sub: "Jejak kontribusimu yang tersimpan",
      href: "/dasbor/pencapaian",
    },
  ];

  return (
    <div>
      {(ringkasanGagal || papanGagal) && (
        <p
          role="alert"
          className="mb-4 border-2 border-gmnimerah-500 bg-gmnimerah-50 px-3 py-2 text-sm font-semibold text-gmnimerah-700"
        >
          Sebagian data ringkasan belum dapat dimuat. Coba muat ulang halaman
          sebentar lagi.
        </p>
      )}
      <WidgetAktivitas />
      <section className="relative isolate overflow-hidden border-2 border-hitam-900 bg-hitam-900 px-5 py-6 text-white shadow-[5px_5px_0_0_#a31520] sm:px-8 sm:py-8">
        <div aria-hidden="true" className="absolute -right-12 -top-16 -z-10 h-56 w-56 rounded-full border-[28px] border-white/5" />
        <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <KickerLabel warne="putih">Ruang gerak kader</KickerLabel>
            <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.18em] text-kertas-300">
              {labelPeriodeMingguan()} <span aria-hidden="true">/</span> mulai {fmtTanggal(awalMingguBerjalan())}
            </p>
            <h1 className="mt-2 font-serif text-3xl font-extrabold leading-tight sm:text-4xl">
              Selamat datang, {sapaan}.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-kertas-200 sm:text-base">
              Gagasan tumbuh saat dibagikan. Lihat jejak pekanmu dan temukan satu langkah berikutnya.
            </p>
          </div>
          {user.permissions.includes("artikel.buat") && (
            <div className="grid w-full gap-3 sm:grid-cols-2 lg:w-auto lg:min-w-[25rem]">
              <Link href="/dasbor/feed#buat-suara" className="inline-flex min-h-12 items-center justify-center gap-2 border-2 border-gmnimerah-500 bg-gmnimerah-600 px-4 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-gmnimerah-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                Buat Suara Kader <span aria-hidden="true">-&gt;</span>
              </Link>
              <Link href="/dasbor/komunitas" className="inline-flex min-h-12 items-center justify-center border-2 border-white/40 bg-white/5 px-4 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-white hover:text-hitam-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                Temukan ruang diskusi
              </Link>
            </div>
          )}
        </div>
        <div className="mt-7 grid gap-4 border-t border-white/20 pt-5 sm:grid-cols-[minmax(0,1fr)_minmax(15rem,0.8fr)] sm:items-end">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-300">Poin pekan ini</p>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="font-serif text-4xl font-extrabold tabular-nums">{ringkasanGagal ? "—" : ringkasan.poinMingguIni}</p>
              <p className="font-mono text-xs text-kertas-300">{ringkasanGagal ? "data belum tersedia" : "poin kontribusi pekan ini"}</p>
            </div>
            <p className="mt-2 text-xs leading-5 text-kertas-300">{ringkasanGagal ? "Coba muat ulang sebentar lagi." : rincianTeks}</p>
          </div>
          <div className="border-l-2 border-gmnimerah-500 pl-4">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-kertas-300">Dibanding pekan lalu</p>
            <p className="mt-1 text-sm font-semibold text-white">
              {perubahanPoin === null
                ? "Perbandingan belum tersedia"
                : ringkasan.poinMingguLalu === 0 && ringkasan.poinMingguIni > 0
                  ? `Kamu sudah memulai: ${ringkasan.poinMingguIni} poin pekan ini`
                  : perubahanPoin > 0
                    ? `+${perubahanPoin} poin dari pekan lalu`
                    : perubahanPoin < 0
                      ? `Pekan lalu ${ringkasan.poinMingguLalu} poin · pekan ini masih berjalan`
                      : "Setara dengan pekan lalu"}
            </p>
          </div>
        </div>
      </section>

      {onboarding && <OnboardingEngagement {...onboarding} />}

      <section aria-label="Pencapaian pekan ini" className="grid gap-3 sm:grid-cols-3">
        {kartu.map((k) => (
          <article key={k.label} className="flex min-h-36 flex-col border border-hitam-200 border-t-4 border-t-gmnimerah-600 bg-white p-4 shadow-sm sm:p-5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700">{k.label}</p>
            <p className="mt-2 font-serif text-3xl font-extrabold tabular-nums text-hitam-900">{k.nilai}</p>
            <p className="mt-1 flex-1 text-xs leading-5 text-hitam-600">{k.sub}</p>
            {k.href && <Link href={k.href} className="mt-2 inline-flex min-h-11 items-center self-start font-mono text-[11px] font-bold uppercase tracking-widest text-gmnimerah-700 hover:text-gmnimerah-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600">Lihat detail <span className="ml-1" aria-hidden="true">-&gt;</span></Link>}
          </article>
        ))}
      </section>

      <section className="mt-7 border border-hitam-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hitam-200 px-4 py-4 sm:px-5">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700">Ruang untuk tumbuh <span aria-hidden="true">/</span> {labelPeriodeMingguan()}</p>
            <h2 className="mt-1 font-serif text-xl font-bold text-hitam-900">Kontribusi pekan ini</h2>
            <p className="mt-1 text-xs text-hitam-500">
              {limaBesar.length > 0 && limaBesar.length < 5
                ? `${limaBesar.length} kader sudah berkontribusi pekan ini.`
                : "Apresiasi untuk gagasan dan percakapan yang menggerakkan."}
            </p>
          </div>
          <Link
            href="/leaderboard"
            className="inline-flex min-h-11 items-center font-mono text-[11px] font-bold uppercase tracking-widest text-gmnimerah-600 hover:text-gmnimerah-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600"
          >
            Papan Penuh -&gt;
          </Link>
        </div>
        {papanGagal ? (
          <p className="px-4 py-6 text-sm text-hitam-500">
            Papan peringkat belum dapat dimuat. Coba muat ulang halaman
            sebentar lagi.
          </p>
        ) : limaBesar.length === 0 ? (
          <div className="flex flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-serif text-base font-bold text-hitam-900">Pekan baru, papan masih terbuka.</p>
              <p className="mt-1 max-w-xl text-sm leading-6 text-hitam-500">
                Belum ada kontribusi berpoin yang tercatat. Mulai dengan satu suara atau komentar bermakna—setiap kader memulai dari langkah pertama.
              </p>
            </div>
            <Link href="/dasbor/feed#buat-suara" className="inline-flex min-h-11 shrink-0 items-center justify-center border-2 border-hitam-900 bg-gmnimerah-600 px-4 font-mono text-xs font-bold uppercase tracking-widest text-white hover:bg-gmnimerah-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600">
              Buat Suara Kader -&gt;
            </Link>
          </div>
        ) : (
          <>
            {ringkasan.peringkat !== null && ringkasan.peringkat > 5 && (
              <div className="border-b-2 border-hitam-900 bg-kertas-100 px-4 py-4 sm:flex sm:items-center sm:justify-between sm:gap-4">
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-600">Posisimu pekan ini</p>
                  <p className="mt-1 font-serif text-xl font-extrabold text-hitam-900">#{ringkasan.peringkat} <span className="font-sans text-sm font-medium text-hitam-600">dari kader yang berkontribusi</span></p>
                  <p className="mt-1 text-sm text-hitam-600">
                    {selisihKeLimaBesar === null || selisihKeLimaBesar === 0
                      ? "Lima besar makin dekat—lanjutkan kontribusimu."
                      : `${selisihKeLimaBesar} poin lagi untuk menyamai ambang lima besar.`}
                  </p>
                </div>
                <Link href="/dasbor/feed#buat-suara" className="mt-3 inline-flex min-h-11 items-center justify-center border-2 border-hitam-900 bg-white px-4 font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-900 hover:bg-hitam-900 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600 sm:mt-0">
                  Tambah kontribusi -&gt;
                </Link>
              </div>
            )}
            {ringkasan.peringkat === null && (
              <div className="border-b border-hitam-100 bg-kertas-100 px-4 py-3 text-sm text-hitam-600">
                {ringkasanGagal
                  ? "Posisi pribadimu belum dapat dimuat saat ini."
                  : ringkasan.poinMingguIni > 0
                    ? "Profilmu tidak ditampilkan di papan peringkat minggu ini."
                    : "Belum ada posisi minggu ini. Satu kontribusi bermakna bisa menjadi awal perjalananmu di papan."}
              </div>
            )}
            <ol>
              {limaTeratas.map((b, i) => {
                const milikSaya = b.userId === user.id;
                return (
                  <li
                    key={b.userId}
                    className={`flex items-center gap-3 border-b border-hitam-100 px-4 py-3.5 last:border-b-0 transition-colors duration-200 hover:bg-kertas-100 motion-reduce:transition-none sm:px-5 ${milikSaya ? "bg-gmnimerah-50 hover:bg-gmnimerah-50" : ""}`}
                  >
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center border font-mono text-sm font-bold ${i === 0 ? "border-gmnimerah-600 bg-gmnimerah-600 text-white" : i === 1 ? "border-hitam-300 bg-white text-hitam-700" : i === 2 ? "border-gmnimerah-200 bg-gmnimerah-50 text-gmnimerah-700" : "border-hitam-100 bg-kertas-100 text-hitam-400"}`}>
                      #{i + 1}
                    </span>
                    <Link
                      href={`/profil/${b.username}`}
                      className="min-w-0 flex-1 truncate font-sans text-sm font-bold text-hitam-900 hover:text-gmnimerah-600"
                    >
                      {b.namaLengkap}
                      {milikSaya && <span className="ml-2 font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-600">Kamu</span>}
                      <span className="ml-2 font-mono text-[11px] font-normal text-hitam-400">
                        @{b.username}
                      </span>
                    </Link>
                    <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-hitam-800">
                      {b.totalPoin} pts
                    </span>
                  </li>
                );
              })}
            </ol>
            {user.permissions.includes("artikel.buat") && (
              <div className="flex flex-col gap-3 border-t border-hitam-200 bg-kertas-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <p className="text-sm text-hitam-600">Papan ini merangkum kontribusi pekan berjalan. Setiap gagasan bermakna punya tempat di sini.</p>
                <Link href="/dasbor/feed#buat-suara" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 border-2 border-hitam-900 bg-hitam-900 px-4 font-mono text-[11px] font-bold uppercase tracking-widest text-white transition-colors duration-200 hover:border-gmnimerah-600 hover:bg-gmnimerah-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600 motion-reduce:transition-none">
                  Tulis kontribusi <span aria-hidden="true">-&gt;</span>
                </Link>
              </div>
            )}
          </>
        )}
      </section>

      <section
        aria-labelledby="analisis-isu-title"
        className="mt-7 flex flex-col gap-5 border border-hitam-200 bg-kertas-100 p-5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <KickerLabel>Ruang kajian kader</KickerLabel>
          <h2
            id="analisis-isu-title"
            className="mt-2 font-serif text-xl font-bold text-hitam-900"
          >
            Analisis isu dan pola narasi
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-hitam-600">
            Bandingkan hingga lima sumber berita untuk menyusun bahan kajian.
            Hasilnya berupa indikasi pola yang tetap perlu diverifikasi; analisis
            menggunakan API key AI milikmu sendiri.
          </p>
        </div>
        <Link
          href="/dasbor/radar"
          className="inline-flex min-h-11 shrink-0 items-center justify-center border-2 border-hitam-900 bg-hitam-900 px-4 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:border-gmnimerah-600 hover:bg-gmnimerah-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600"
        >
          Buka Radar Narasi -&gt;
        </Link>
      </section>
    </div>
  );
}
