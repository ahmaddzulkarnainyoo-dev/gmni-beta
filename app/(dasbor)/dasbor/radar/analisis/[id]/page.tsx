import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getRadarAccess } from "@/lib/radar-access";
import { RadarDetail } from "@/components/radar/RadarDetail";

export const runtime = "nodejs";

export default async function RadarAnalisisPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await getRadarAccess();
  if (!access.user) redirect(access.status === 401 ? "/login" : "/dasbor");
  const { id } = await params;
  const laporan = await prisma.radarLaporan.findFirst({
    where: { id, userId: access.user.id },
    select: {
      id: true,
      topik: true,
      status: true,
      ringkasanAi: true,
      kajianSiapPakai: true,
      errorCode: true,
      createdAt: true,
      sumber: {
        orderBy: { id: "asc" },
        select: { id: true, url: true, judul: true, ringkasan: true, tanggal: true, status: true, errorCode: true },
      },
      pola: {
        orderBy: { confidence: "desc" },
        select: { id: true, jenis: true, judul: true, deskripsi: true, confidence: true, sumberIds: true },
      },
      chatSesi: {
        orderBy: { createdAt: "asc" },
        take: 40,
        select: { id: true, role: true, pesan: true, createdAt: true },
      },
    },
  });
  if (!laporan) notFound();

  return (
    <RadarDetail
      laporan={{
        ...laporan,
        createdAt: laporan.createdAt.toISOString(),
        sumber: laporan.sumber.map((item) => ({
          ...item,
          tanggal: item.tanggal?.toISOString() ?? null,
        })),
        chatSesi: laporan.chatSesi.map((item) => ({
          ...item,
          createdAt: item.createdAt.toISOString(),
        })),
      }}
    />
  );
}