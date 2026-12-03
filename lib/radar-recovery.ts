import "server-only";
import { StatusRadarLaporan } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/** Mark reports abandoned by a terminated serverless request as retryable failures. */
export async function pulihkanAnalisisRadarUsang(userId: string) {
  const batasUsang = new Date(Date.now() - 3 * 60_000);
  await prisma.radarLaporan.updateMany({
    where: {
      userId,
      status: StatusRadarLaporan.PROSES,
      createdAt: { lt: batasUsang },
    },
    data: {
      status: StatusRadarLaporan.GAGAL,
      errorCode: "RADAR_ANALISIS_GAGAL",
    },
  });
}
