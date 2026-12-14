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

export default async function RadarWorkspacePage() {
  const access = await getRadarAccess();
  if (!access.user) redirect(access.status === 401 ? "/login" : "/dasbor");

  let laporan: LaporanRadarRingkas[] = [];
  let key: { provider: string; model: string; updatedAt: Date } | null = null;
  let databaseReady = true;

  try {
    await pulihkanAnalisisRadarUsang(access.user.id);
    [laporan, key] = await Promise.all([
      prisma.radarLaporan.findMany({
        where: { userId: access.user.id }, orderBy: { createdAt: "desc" }, take: 20,
        select: { id: true, topik: true, mode: true, status: true, errorCode: true, createdAt: true,
          _count: { select: { pola: true, sumber: true, catatanBahasa: true } } },
      }),
      prisma.aiApiKey.findUnique({ where: { userId: access.user.id }, select: { provider: true, model: true, updatedAt: true } }),
    ]);
  } catch (error) {
    databaseReady = false;
    console.error("[radar] Database belum siap:", error instanceof Error ? error.message : "unknown");
  }

  return (
    <main className="min-h-screen bg-kertas-150">
      <div className="border-b border-hitam-900 bg-hitam-900 text-white">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
          <div><p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#c49a55]">Info Marhaen / Radar</p><p className="font-serif text-lg font-bold">Ruang analisis narasi</p></div>
          <a href="/dasbor/radar" className="border border-white/30 px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-white/80 hover:border-white hover:text-white">← Kembali</a>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-10">
        <RadarDashboard
          laporan={laporan.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() }))}
          konfigurasi={key ? { hasKey: true, provider: key.provider, model: key.model, updatedAt: key.updatedAt.toISOString() } : { hasKey: false, provider: null, model: null, updatedAt: null }}
          providers={Object.entries(PROVIDER_AI_RADAR).map(([id, value]) => ({ id, ...value }))}
          encryptionReady={radarEncryptionReady()}
          databaseReady={databaseReady}
          initialShowIntro={false}
          workspace
        />
      </div>
    </main>
  );
}
