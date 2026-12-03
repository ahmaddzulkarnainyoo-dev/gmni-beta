import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validasiAksesCron } from "@/lib/cron-auth";

const HARI_MS = 24 * 60 * 60 * 1000;
const OFFSET_WIB_MS = 7 * 60 * 60 * 1000;

function rentangDigest(sekarang: Date) {
  const waktuWib = new Date(sekarang.getTime() + OFFSET_WIB_MS);
  const hariSejakSenin = (waktuWib.getUTCDay() + 6) % 7;
  waktuWib.setUTCHours(0, 0, 0, 0);
  waktuWib.setUTCDate(waktuWib.getUTCDate() - hariSejakSenin);

  const akhirMingguSebelumnya = new Date(waktuWib.getTime() - OFFSET_WIB_MS);
  const mulaiMingguSebelumnya = new Date(akhirMingguSebelumnya.getTime() - 7 * HARI_MS);
  const mingguSebelumnyaWib = new Date(waktuWib.getTime() - 7 * HARI_MS);

  return {
    mulai: mulaiMingguSebelumnya,
    selesai: akhirMingguSebelumnya,
    kunciMinggu: mingguSebelumnyaWib.toISOString().slice(0, 10),
  };
}

type AktivitasRuang = {
  nama: string;
  jumlahAcara: number;
  pengumumanDiperbarui: boolean;
};

type RingkasanKader = {
  namaRuang: Map<string, string>;
  jumlahAcara: number;
  jumlahPengumuman: number;
};

function potongan(items: RingkasanKader): string {
  const ruang = Array.from(items.namaRuang.values());
  const tampil = ruang.slice(0, 4).join(", ");
  const tambahan = ruang.length > 4 ? `, dan ${ruang.length - 4} ruang lainnya` : "";
  const bagian: string[] = [];
  if (items.jumlahAcara > 0) {
    bagian.push(`${items.jumlahAcara} acara akan berlangsung dalam 7 hari ke depan`);
  }
  if (items.jumlahPengumuman > 0) {
    bagian.push(`${items.jumlahPengumuman} pengumuman diperbarui minggu lalu`);
  }
  return `${bagian.join(". ")}. Ruang terkait: ${tampil}${tambahan}.`;
}

export async function GET(request: Request) {
  if (!validasiAksesCron(request)) {
    return NextResponse.json({ error: "Akses cron ditolak." }, { status: 403 });
  }

  try {
    const sekarang = new Date();
    const rentang = rentangDigest(sekarang);
    const batasAcara = new Date(sekarang.getTime() + 7 * HARI_MS);
    const [acara, pengumuman] = await Promise.all([
      prisma.acaraKomunitas.findMany({
        where: {
          status: "TERJADWAL",
          mulaiAt: { gt: sekarang, lte: batasAcara },
          ruang: { aktif: true },
        },
        select: {
          ruangId: true,
          ruang: { select: { nama: true } },
        },
      }),
      prisma.pengumumanRuang.findMany({
        where: {
          aktif: true,
          updatedAt: { gte: rentang.mulai, lt: rentang.selesai },
          ruang: { aktif: true },
        },
        select: {
          ruangId: true,
          ruang: { select: { nama: true } },
        },
      }),
    ]);

    const aktivitasRuang = new Map<string, AktivitasRuang>();
    for (const item of acara) {
      const aktivitas = aktivitasRuang.get(item.ruangId) ?? {
        nama: item.ruang.nama,
        jumlahAcara: 0,
        pengumumanDiperbarui: false,
      };
      aktivitas.jumlahAcara += 1;
      aktivitasRuang.set(item.ruangId, aktivitas);
    }
    for (const item of pengumuman) {
      const aktivitas = aktivitasRuang.get(item.ruangId) ?? {
        nama: item.ruang.nama,
        jumlahAcara: 0,
        pengumumanDiperbarui: false,
      };
      aktivitas.pengumumanDiperbarui = true;
      aktivitasRuang.set(item.ruangId, aktivitas);
    }

    if (aktivitasRuang.size === 0) {
      return NextResponse.json({ ok: true, ruangAktif: 0, anggotaDiproses: 0, digestDibuat: 0 });
    }

    const keanggotaan = await prisma.keanggotaanRuang.findMany({
      where: {
        ruangId: { in: Array.from(aktivitasRuang.keys()) },
        user: { statusAkun: "AKTIF", terimaDigestKomunitas: true },
      },
      select: { userId: true, ruangId: true },
    });
    const ringkasanKader = new Map<string, RingkasanKader>();
    for (const anggota of keanggotaan) {
      const aktivitas = aktivitasRuang.get(anggota.ruangId);
      if (!aktivitas) continue;
      const ringkasan = ringkasanKader.get(anggota.userId) ?? {
        namaRuang: new Map<string, string>(),
        jumlahAcara: 0,
        jumlahPengumuman: 0,
      };
      ringkasan.namaRuang.set(anggota.ruangId, aktivitas.nama);
      ringkasan.jumlahAcara += aktivitas.jumlahAcara;
      if (aktivitas.pengumumanDiperbarui) ringkasan.jumlahPengumuman += 1;
      ringkasanKader.set(anggota.userId, ringkasan);
    }

    const notifikasi = Array.from(ringkasanKader, ([userId, ringkasan]) => ({
      userId,
      judul: "Ringkasan komunitas mingguan",
      isi: `${potongan(ringkasan)} Buka Komunitas Isu untuk melihat detail.`,
      tipe: "INFO" as const,
      tautan: "/dasbor/komunitas",
      kunciIdempotensi: `komunitas-digest:${rentang.kunciMinggu}:${userId}`,
    }));

    let digestDibuat = 0;
    for (let i = 0; i < notifikasi.length; i += 500) {
      const hasil = await prisma.notifikasi.createMany({
        data: notifikasi.slice(i, i + 500),
        skipDuplicates: true,
      });
      digestDibuat += hasil.count;
    }

    return NextResponse.json({
      ok: true,
      ruangAktif: aktivitasRuang.size,
      anggotaDiproses: ringkasanKader.size,
      digestDibuat,
    });
  } catch (error) {
    console.error("[cron/digest-komunitas] Gagal:", error);
    return NextResponse.json({ error: "Pembuatan digest komunitas gagal." }, { status: 500 });
  }
}
