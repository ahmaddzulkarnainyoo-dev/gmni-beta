import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireActiveUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { AgendaKomunitas } from "@/components/dasbor/AgendaKomunitas";
import { PengumumanKomunitas } from "@/components/dasbor/PengumumanKomunitas";
import { PollingKomunitas } from "@/components/dasbor/PollingKomunitas";
import { PromptKomunitas } from "@/components/dasbor/PromptKomunitas";
import { ambilIdKaderTerblokir } from "@/lib/blokir";

export const metadata: Metadata = { title: "Agenda Komunitas" };
export const dynamic = "force-dynamic";

export default async function HalamanAgendaKomunitas({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireActiveUser();
  const { id } = await params;
  const ruang = await prisma.ruangKomunitas.findUnique({
    where: { id },
    select: {
      id: true,
      nama: true,
      deskripsi: true,
      aturan: true,
      aktif: true,
      moderatorId: true,
      tag: { select: { nama: true } },
    },
  });
  if (!ruang) notFound();

  const [keanggotaan, punyaIzinKontribusi] = await Promise.all([
    prisma.keanggotaanRuang.findUnique({
      where: { ruangId_userId: { ruangId: id, userId: user.id } },
      select: { ruangId: true },
    }),
    Promise.resolve(user.permissions.includes("artikel.buat")),
  ]);
  const dapatKelola = ruang.moderatorId === user.id || user.permissions.includes("komunitas.kelola");
  if ((!keanggotaan && !dapatKelola) || (!punyaIzinKontribusi && !dapatKelola)) {
    redirect("/dasbor/komunitas");
  }
  const idTerblokir = await ambilIdKaderTerblokir(user.id);

  const [acara, pengumuman, daftarPolling, daftarPrompt] = await Promise.all([
    prisma.acaraKomunitas.findMany({
      where: { ruangId: id, mulaiAt: { gte: new Date() } },
      orderBy: { mulaiAt: "asc" },
      select: {
        id: true,
        judul: true,
        deskripsi: true,
        lokasi: true,
        mulaiAt: true,
        selesaiAt: true,
        status: true,
        _count: { select: { rsvp: true } },
        rsvp: {
          where: { userId: user.id },
          select: { userId: true },
        },
      },
    }),
    prisma.pengumumanRuang.findUnique({
      where: { ruangId: id },
      select: { id: true, judul: true, isi: true, tautanUrl: true, aktif: true },
    }),
    prisma.jajakPendapatKomunitas.findMany({
      where: { ruangId: id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        pertanyaan: true,
        tutupAt: true,
        pilihan: {
          orderBy: { urutan: "asc" },
          select: {
            id: true,
            teks: true,
            _count: { select: { suara: true } },
          },
        },
        suara: {
          where: { userId: user.id },
          select: { pilihanId: true },
        },
      },
    }),
    prisma.promptKomunitas.findMany({
      where: { ruangId: id },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        pertanyaan: true,
        tutupAt: true,
        createdAt: true,
        respons: {
          where: {
            status: "TAMPIL",
            user: { statusAkun: "AKTIF", id: { notIn: idTerblokir } },
          },
          orderBy: dapatKelola
            ? [{ jumlahLaporan: "desc" }, { createdAt: "desc" }]
            : { createdAt: "desc" },
          take: 20,
          select: {
            userId: true,
            isi: true,
            jumlahLaporan: true,
            createdAt: true,
            user: { select: { namaLengkap: true, username: true, profilTersembunyi: true } },
          },
        },
      },
    }),
  ]);
  const responsSaya = daftarPrompt.length > 0
    ? await prisma.responsPromptKomunitas.findMany({
        where: { promptId: { in: daftarPrompt.map((item) => item.id) }, userId: user.id },
        select: { promptId: true, isi: true, status: true },
      })
    : [];
  const isiResponsSaya = new Map(
    responsSaya.map((item) => [
      item.promptId,
      { isi: item.status === "TAMPIL" ? item.isi : "", disembunyikan: item.status === "DISEMBUNYIKAN" },
    ]),
  );

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href="/dasbor/komunitas"
        className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-500 hover:text-gmnimerah-700"
      >
        ← Semua komunitas isu
      </Link>
      <header className="mb-6 mt-4 border-b-2 border-hitam-900 pb-4">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-600">
          Isu · {ruang.tag.nama}
        </p>
        <h1 className="mt-1 font-serif text-3xl font-extrabold text-hitam-900">{ruang.nama}</h1>
        <p className="mt-2 text-sm leading-relaxed text-hitam-600">{ruang.deskripsi}</p>
        {!ruang.aktif && (
          <p className="mt-3 border-l-2 border-gmnimerah-600 pl-3 text-xs text-gmnimerah-700">
            Ruang ini sedang ditutup; RSVP baru dan acara baru tidak tersedia.
          </p>
        )}
      </header>
      <PengumumanKomunitas
        ruangId={id}
        ruangAktif={ruang.aktif}
        dapatKelola={dapatKelola}
        awal={pengumuman}
      />
      <PromptKomunitas
        ruangId={id}
        userId={user.id}
        ruangAktif={ruang.aktif}
        dapatKelola={dapatKelola}
        dapatMenjawab={Boolean(keanggotaan) && punyaIzinKontribusi}
        awal={daftarPrompt.map((item) => ({
          id: item.id,
          pertanyaan: item.pertanyaan,
          tutupAt: item.tutupAt.toISOString(),
          aktif: item.tutupAt > new Date(),
          dibuatAt: item.createdAt.toISOString(),
          responsSaya: isiResponsSaya.get(item.id)?.isi ?? "",
          responsSayaDisembunyikan: isiResponsSaya.get(item.id)?.disembunyikan ?? false,
          respons: item.respons.map((respons) => ({
            userId: respons.userId,
            isi: respons.isi,
            dibuatAt: respons.createdAt.toISOString(),
            jumlahLaporan: dapatKelola ? respons.jumlahLaporan : 0,
            nama: respons.user.profilTersembunyi ? "Kader" : respons.user.namaLengkap,
            username: respons.user.profilTersembunyi ? null : respons.user.username,
          })),
        }))}
      />
      <PollingKomunitas
        ruangId={id}
        ruangAktif={ruang.aktif}
        dapatKelola={dapatKelola}
        dapatMemilih={Boolean(keanggotaan) && punyaIzinKontribusi}
        awal={daftarPolling.map((item) => ({
          id: item.id,
          pertanyaan: item.pertanyaan,
          tutupAt: item.tutupAt.toISOString(),
          terbuka: item.tutupAt > new Date(),
          pilihanSayaId: item.suara[0]?.pilihanId ?? null,
          pilihan: item.pilihan.map((pilihan) => ({
            id: pilihan.id,
            teks: pilihan.teks,
            jumlahSuara: pilihan._count.suara,
          })),
        }))}
      />
      <AgendaKomunitas
        ruangId={id}
        ruangAktif={ruang.aktif}
        dapatKelola={dapatKelola}
        dapatRsvp={Boolean(keanggotaan) && punyaIzinKontribusi}
        acara={acara.map((item) => ({
          id: item.id,
          judul: item.judul,
          deskripsi: item.deskripsi,
          lokasi: item.lokasi,
          mulaiAt: item.mulaiAt.toISOString(),
          selesaiAt: item.selesaiAt.toISOString(),
          status: item.status,
          jumlahRsvp: item._count.rsvp,
          sudahRsvp: item.rsvp.length > 0,
        }))}
      />
      <details className="mt-8 border-t border-hitam-300 pt-4">
        <summary className="cursor-pointer font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-600">
          Aturan komunitas
        </summary>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-hitam-600">{ruang.aturan}</p>
      </details>
    </div>
  );
}
