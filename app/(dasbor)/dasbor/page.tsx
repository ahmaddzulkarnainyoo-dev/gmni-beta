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
    peringkat: null,
    streak: 0,
    jumlahBadge: 0,
    rincian: [],
    gagalTotal: false,
    tabelGamifikasiHilang: false,
  };
  const [ringkasanHasil, limaBesarHasil] = await Promise.all([
    amanAsync(() => ambilRingkasanKader(user.id), null),
    amanAsync(() => ambilPeringkatMingguan(5), null),
  ]);
  // Banner HANYA bila DB benar-benar tak terjangkau: hasil null (query
  // melempar error non-skema) atau flag gagalTotal (semua bagian gagal).
  // Data nol / tabel gamifikasi belum di-push → tampil 0, tanpa banner palsu.
  const ringkasanGagal =
    ringkasanHasil === null || ringkasanHasil.gagalTotal;
  const papanGagal = limaBesarHasil === null;
  const ringkasan: RingkasanKader = ringkasanHasil ?? RINGKASAN_KOSONG;
  const limaBesar: BarisPeringkat = limaBesarHasil ?? [];

  const rincianTeks = ringkasan.rincian.length > 0
    ? ringkasan.rincian.map((r) => `${labelJenis(r.jenis)} x${r.jumlah}`).join(" - ")
    : (ringkasan.poinMingguIni > 0 ? "Poin dari periode sebelumnya" : "Belum ada aktivitas tercatat");

  const kartu: Array<{ label: string; nilai: string; sub: string; href?: string }> = [
    {
      label: "Poin Minggu Ini",
      nilai: String(ringkasan.poinMingguIni),
      sub: rincianTeks,
    },
    {
      label: "Peringkat",
      nilai: ringkasan.peringkat ? `#${ringkasan.peringkat}` : "-",
      sub: "Di antara kader aktif minggu ini",
      href: "/leaderboard",
    },
    {
      label: "Streak Aktif",
      nilai: ringkasan.streak > 0 ? `${ringkasan.streak} hari` : "-",
      sub: "Badge di 3 - 7 - 30 hari",
    },
    {
      label: "Lencana",
      nilai: String(ringkasan.jumlahBadge),
      sub: "Trophy case permanen",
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
      <KickerLabel>Dasbor Kader</KickerLabel>
      <h1 className="mt-2 font-serif text-3xl font-extrabold text-hitam-900">
        Ringkasan Perjuangan
      </h1>
      <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-hitam-400">
        Periode {labelPeriodeMingguan()} - mulai {fmtTanggal(awalMingguBerjalan())}
      </p>

      {onboarding && <OnboardingEngagement {...onboarding} />}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kartu.map((k) => (
          <div key={k.label} className="border-2 border-hitam-900 bg-white p-4">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-600">
              {k.label}
            </p>
            <p className="mt-1 font-serif text-3xl font-extrabold text-hitam-900">{k.nilai}</p>
            <p className="mt-1 text-xs text-hitam-500">{k.sub}</p>
            {k.href && (
              <Link
                href={k.href}
                className="mt-2 inline-block font-mono text-[11px] font-bold uppercase tracking-widest text-gmnimerah-600 hover:text-gmnimerah-700"
              >
                Lihat -&gt;
              </Link>
            )}
          </div>
        ))}
      </div>

      <section
        aria-labelledby="analisis-isu-title"
        className="mt-8 flex flex-col gap-5 border-2 border-hitam-900 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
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

      <section className="mt-8 border-2 border-hitam-900 bg-white">
        <div className="flex items-center justify-between border-b-2 border-hitam-900 px-4 py-3">
          <h2 className="font-serif text-lg font-bold text-hitam-900">Lima Besar Pekan Ini</h2>
          <Link
            href="/leaderboard"
            className="font-mono text-[11px] font-bold uppercase tracking-widest text-gmnimerah-600 hover:text-gmnimerah-700"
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
          <p className="px-4 py-6 text-sm text-hitam-500">
            Belum ada poin tercatat minggu ini. Tulis artikel, berkomentar, atau kirim pesan untuk
            membuka papan peringkat.
          </p>
        ) : (
          <ol>
            {limaBesar.map((b, i) => (
              <li
                key={b.userId}
                className="flex items-center gap-3 border-b border-hitam-100 px-4 py-2.5 last:border-b-0"
              >
                <span className="w-8 font-mono text-sm font-bold text-hitam-400">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <Link
                  href={`/profil/${b.username}`}
                  className="min-w-0 flex-1 truncate font-sans text-sm font-bold text-hitam-900 hover:text-gmnimerah-600"
                >
                  {b.namaLengkap}
                  <span className="ml-2 font-mono text-[11px] font-normal text-hitam-400">
                    @{b.username}
                  </span>
                </Link>
                <span className="font-mono text-sm font-bold text-gmnimerah-600">
                  {b.totalPoin} pts
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
