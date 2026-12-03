import { prisma } from "@/lib/prisma";

type NotifikasiInteraksi = {
  id: string;
  userId: string;
  judul: string;
  isi: string;
  tautan: string;
};

export async function simpanNotifikasiInteraksi(
  notifikasi: NotifikasiInteraksi,
): Promise<void> {
  await prisma.notifikasi.upsert({
    where: { id: notifikasi.id },
    create: {
      ...notifikasi,
      tipe: "INFO",
      dibaca: false,
    },
    update: {
      judul: notifikasi.judul,
      isi: notifikasi.isi,
      tautan: notifikasi.tautan,
      dibaca: false,
      createdAt: new Date(),
    },
  });
}
