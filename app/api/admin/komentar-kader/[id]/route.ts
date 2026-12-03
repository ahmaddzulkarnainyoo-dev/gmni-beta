import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";
import type { Prisma } from "@prisma/client";

type AksiModerasi = "SEMBUNYIKAN" | "TAMPILKAN" | "BENARKAN_LAPORAN";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requirePermission("komentar.moderasi");
  const { id } = await params;
  const komentar = await prisma.komentarPostingan.findUnique({ where: { id } });
  if (!komentar) return NextResponse.json({ error: "Komentar kader tidak ditemukan." }, { status: 404 });

  let aksi: AksiModerasi | null = null;
  try {
    const body: unknown = await request.json();
    if (body && typeof body === "object" && !Array.isArray(body) && "aksi" in body) {
      const nilai = body.aksi;
      if (nilai === "SEMBUNYIKAN" || nilai === "TAMPILKAN" || nilai === "BENARKAN_LAPORAN") aksi = nilai;
    }
  } catch {
    return NextResponse.json({ error: "Isi permintaan tidak valid." }, { status: 400 });
  }
  if (!aksi) return NextResponse.json({ error: "Aksi moderasi tidak dikenal." }, { status: 400 });

  const data: Prisma.KomentarPostinganUpdateInput =
    aksi === "SEMBUNYIKAN"
      ? { status: "DISEMBUNYIKAN" }
      : aksi === "TAMPILKAN"
        ? { status: "TAMPIL" }
        : { jumlahLaporan: 0 };
  const aksiLog = {
    SEMBUNYIKAN: "komentar_kader.sembunyikan",
    TAMPILKAN: "komentar_kader.tampilkan",
    BENARKAN_LAPORAN: "komentar_kader.laporan_dibenarkan",
  }[aksi];

  await prisma.$transaction([
    prisma.komentarPostingan.update({ where: { id }, data }),
    prisma.auditLog.create({
      data: {
        aktorId: user.id,
        aksi: aksiLog,
        entitasTipe: "KomentarPostingan",
        entitasId: id,
        dataSebelum: { status: komentar.status, jumlahLaporan: komentar.jumlahLaporan },
        dataSesudah: data as Prisma.InputJsonValue,
      },
    }),
  ]);
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requirePermission("komentar.moderasi");
  const { id } = await params;
  const komentar = await prisma.komentarPostingan.findUnique({ where: { id } });
  if (!komentar) return NextResponse.json({ error: "Komentar kader tidak ditemukan." }, { status: 404 });

  await prisma.$transaction([
    prisma.komentarPostingan.delete({ where: { id } }),
    prisma.auditLog.create({
      data: {
        aktorId: user.id,
        aksi: "komentar_kader.hapus",
        entitasTipe: "KomentarPostingan",
        entitasId: id,
        dataSebelum: {
          isi: komentar.isi,
          status: komentar.status,
          jumlahLaporan: komentar.jumlahLaporan,
          parentId: komentar.parentId,
        },
      },
    }),
  ]);
  return NextResponse.json({ ok: true });
}
