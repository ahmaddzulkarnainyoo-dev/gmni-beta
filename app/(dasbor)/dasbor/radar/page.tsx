import { redirect } from "next/navigation";
import { PROVIDER_AI_RADAR, radarEncryptionReady } from "@/lib/ai-keys";
import { prisma } from "@/lib/prisma";
import { getRadarAccess } from "@/lib/radar-access";
import { pulihkanAnalisisRadarUsang } from "@/lib/radar-recovery";
import { RadarDashboard } from "@/components/radar/RadarDashboard";

export const runtime = "nodejs";

type LaporanRadarRingkas = {
  id: string;
  topik: string;
  mode: string;
  status: string;
  errorCode: string | null;
  createdAt: Date;
  _count: { pola: number; sumber: number; catatanBahasa: number };
};

export default async function RadarPage() {
  const access = await getRadarAccess();
  if (!access.user) redirect(access.status === 401 ? "/login" : "/dasbor");

  let laporan: LaporanRadarRingkas[] = [];
  let key: { provider: string; model: string; updatedAt: Date } | null = null;
  let databaseReady = true;

  try {
    // A timed-out serverless request cannot update its report after the platform
    // stops it. Expire old PROCESS records when the owner next opens Radar.
    await pulihkanAnalisisRadarUsang(access.user.id);
    [laporan, key] = await Promise.all([
      prisma.radarLaporan.findMany({
        where: { userId: access.user.id },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          topik: true,
          mode: true,
          status: true,
          errorCode: true,
          createdAt: true,
          _count: { select: { pola: true, sumber: true, catatanBahasa: true } },
        },
      }),
      prisma.aiApiKey.findUnique({
        where: { userId: access.user.id },
        select: { provider: true, model: true, updatedAt: true },
      }),
    ]);
  } catch (error) {
    // Radar may be deployed before its database migration has been applied.
    // Keep the dashboard usable enough to explain the setup issue instead of
    // sending the kader to the generic dashboard error boundary.
    databaseReady = false;
    console.error(
      "[radar] Database belum siap:",
      error instanceof Error ? error.message : "unknown",
    );
  }

  return (
    <RadarDashboard
      laporan={laporan.map((item) => ({
        ...item,
        createdAt: item.createdAt.toISOString(),
      }))}
      konfigurasi={key ? {
        hasKey: true,
        provider: key.provider,
        model: key.model,
        updatedAt: key.updatedAt.toISOString(),
      } : { hasKey: false, provider: null, model: null, updatedAt: null }}
      providers={Object.entries(PROVIDER_AI_RADAR).map(([id, value]) => ({ id, ...value }))}
      encryptionReady={radarEncryptionReady()}
      databaseReady={databaseReady}
    />
  );
}
