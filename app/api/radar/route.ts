import { NextResponse } from "next/server";
import { ModeRadar, StatusRadarLaporan, StatusRadarSumber } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getRadarAccess } from "@/lib/radar-access";
import { dekripsiApiKey, radarEncryptionReady } from "@/lib/ai-keys";
import { analisisBahasaRadar, analisisRadar } from "@/lib/ai-analyze";
import { scrapeUrl, ScrapeError } from "@/lib/scrape";
import { pesanRadar, RADAR_ERROR } from "@/lib/radar-errors";
import { lewatRateLimit } from "@/lib/rate-limit";
import { pulihkanAnalisisRadarUsang } from "@/lib/radar-recovery";
import { bacaSumberUnggahan, RadarUploadError } from "@/lib/radar-upload";

export const runtime = "nodejs";
export const maxDuration = 60;

type PreviewCluster = { id: string; label: string; keywords: string[]; sourceUrls: string[]; reason: string };

function balasanAkses(status: number) {
  return NextResponse.json(
    { error: status === 401 ? "Sesi tidak aktif." : "Tidak memiliki izin Radar." },
    { status },
  );
}

export async function GET() {
  const access = await getRadarAccess();
  if (!access.user) return balasanAkses(access.status);
  if (!lewatRateLimit(`radar-analysis:${access.user.id}`, 2, 60_000)) {
    return NextResponse.json({ error: "Terlalu banyak analisis. Coba lagi sebentar." }, { status: 429 });
  }
  await pulihkanAnalisisRadarUsang(access.user.id);
  const laporan = await prisma.radarLaporan.findMany({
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
  });
  return NextResponse.json({ laporan });
}

export async function POST(request: Request) {
  const access = await getRadarAccess();
  if (!access.user) return balasanAkses(access.status);
  if (!radarEncryptionReady()) {
    return NextResponse.json(
      { error: "Pengaturan keamanan Radar belum disiapkan oleh pengelola situs." },
      { status: 503 },
    );
  }

  let body: { mode?: unknown; topik?: unknown; urls?: unknown; previewClusters?: unknown };
  let uploadForm: FormData | null = null;
  try {
    if (request.headers.get("content-type")?.includes("multipart/form-data")) {
      const form = await request.formData();
      uploadForm = form;
      const rawUrls = form.get("urls");
      const rawClusters = form.get("previewClusters");
      const formUrls = typeof rawUrls === "string" ? JSON.parse(rawUrls) : [];
      body = {
        mode: form.get("mode"),
        topik: form.get("topik"),
        urls: formUrls,
        previewClusters: typeof rawClusters === "string" ? JSON.parse(rawClusters) : [],
      };
    } else {
      body = (await request.json()) as { mode?: unknown; topik?: unknown; urls?: unknown; previewClusters?: unknown };
    }
  } catch (error) {
    return NextResponse.json({ error: error instanceof RadarUploadError ? pesanRadar(error.code) : "Format permintaan tidak valid." }, { status: 400 });
  }
  const mode = body.mode;
  const topik = typeof body.topik === "string" ? body.topik.trim() : "";
  const urls = Array.isArray(body.urls)
    ? [...new Set(body.urls.filter((url): url is string => typeof url === "string").map((url) => url.trim()).filter(Boolean))]
    : [];
  const previewClusters: PreviewCluster[] = Array.isArray(body.previewClusters)
    ? body.previewClusters.flatMap((item): PreviewCluster[] => {
        if (!item || typeof item !== "object") return [];
        const value = item as Record<string, unknown>;
        if (typeof value.id !== "string" || typeof value.label !== "string" || !Array.isArray(value.keywords) || !Array.isArray(value.sourceUrls)) return [];
        const sourceUrls = value.sourceUrls.filter((url): url is string => typeof url === "string" && urls.includes(url)).slice(0, 10);
        if (!sourceUrls.length) return [];
        return [{
          id: value.id.slice(0, 80),
          label: value.label.trim().slice(0, 180) || "Narasi",
          keywords: value.keywords.filter((keyword): keyword is string => typeof keyword === "string").map((keyword) => keyword.trim().slice(0, 60)).filter(Boolean).slice(0, 8),
          sourceUrls: [...new Set(sourceUrls)],
          reason: typeof value.reason === "string" ? value.reason.trim().slice(0, 500) : "Pengelompokan eksploratif berdasarkan kemiripan kosakata; bukan bukti framing atau koordinasi.",
        }];
      })
    : [];
  if (
    !topik ||
    topik.length > 160 ||
    (mode !== ModeRadar.BEDAH_BAHASA && mode !== ModeRadar.BANDINGKAN_SUMBER) ||
    (mode === ModeRadar.BEDAH_BAHASA && urls.length !== 1) ||
    (mode === ModeRadar.BANDINGKAN_SUMBER && (urls.length < 2 || urls.length > 10 || previewClusters.length === 0))
  ) {
    return NextResponse.json(
      {
        error: mode === ModeRadar.BEDAH_BAHASA
          ? "Pertanyaan wajib diisi dan Bedah Bahasa memerlukan tepat 1 URL artikel."
          : "Susun cluster awal, lalu masukkan 2 sampai 10 URL unik untuk membandingkan sumber.",
      },
      { status: 400 },
    );
  }

  const now = new Date();
  const startOfDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const countToday = await prisma.radarLaporan.count({
    where: { userId: access.user.id, createdAt: { gte: startOfDay } },
  });
  if (countToday >= 10) {
    return NextResponse.json({ error: pesanRadar("RADAR_BATAS_HARIAN") }, { status: 429 });
  }

  const key = await prisma.aiApiKey.findUnique({ where: { userId: access.user.id } });
  if (!key) return NextResponse.json({ error: pesanRadar("API_KEY_KOSONG") }, { status: 400 });

  const fetched = await Promise.all(urls.map(async (url) => {
    try {
      return { ok: true as const, url, data: await scrapeUrl(url), fileName: null as string | null };
    } catch (error) {
      const code = error instanceof ScrapeError ? error.code : "SCRAPE_GAGAL";
      return { ok: false as const, url, code };
    }
  }));
  if (uploadForm) {
    try {
      const uploadedSources = await bacaSumberUnggahan(uploadForm, urls, new Set(fetched.filter((item) => !item.ok).map((item) => item.url)));
      const uploadsByUrl = new Map(uploadedSources.map((source) => [source.url, source]));
      for (let index = 0; index < fetched.length; index += 1) {
        const item = fetched[index];
        const upload = !item.ok ? uploadsByUrl.get(item.url) : undefined;
        if (upload && !item.ok) fetched[index] = { ok: true as const, url: item.url, data: { url: item.url, judul: upload.title, tanggal: null, teks: upload.text }, fileName: upload.fileName };
      }
    } catch (error) {
      return NextResponse.json({ error: error instanceof RadarUploadError ? pesanRadar(error.code) : "Format permintaan tidak valid." }, { status: 400 });
    }
  }

  const laporan = await prisma.radarLaporan.create({
    data: {
      userId: access.user.id,
      topik,
      mode,
      status: StatusRadarLaporan.PROSES,
    },
    select: { id: true },
  });

  try {
    const sources = await Promise.all(fetched.map((item) =>
      prisma.radarSumber.create({
        data: {
          laporanId: laporan.id,
          url: item.ok ? item.data.url : item.url,
          judul: item.ok ? item.data.judul : null,
          fileName: item.ok ? item.fileName : null,
          tanggal: item.ok ? item.data.tanggal : null,
          status: item.ok
            ? StatusRadarSumber.BERHASIL
            : item.code === "SCRAPE_TIMEOUT"
              ? StatusRadarSumber.TIMEOUT
              : StatusRadarSumber.GAGAL,
          errorCode: item.ok ? null : item.code,
        },
        select: { id: true, url: true, judul: true, tanggal: true, status: true },
      }),
    ));

    const usable = fetched.flatMap((item, index) =>
      item.ok
        ? [{ ...item.data, id: sources[index].id, tanggal: item.data.tanggal?.toISOString() ?? null }]
        : [],
    );
    if (!usable.length) throw new Error("RADAR_ANALISIS_GAGAL");
    if (mode === ModeRadar.BANDINGKAN_SUMBER && usable.length < 2) {
      throw new Error("RADAR_SUMBER_KURANG");
    }

    if (mode === ModeRadar.BEDAH_BAHASA) {
      const result = await analisisBahasaRadar(
        key.provider,
        key.model,
        dekripsiApiKey(key.encryptedKey),
        topik,
        usable[0],
      );
      await prisma.$transaction([
        prisma.radarSumber.updateMany({
          where: { id: usable[0].id, laporanId: laporan.id },
          data: { ringkasan: result.ringkasan },
        }),
        prisma.radarCatatanBahasa.createMany({
          data: result.catatan.map((item) => ({
            laporanId: laporan.id,
            sumberId: usable[0].id,
            jenis: item.jenis,
            judul: item.judul,
            kutipan: item.kutipan,
            analisis: item.analisis,
            pembacaanAlternatif: item.pembacaanAlternatif,
            saranVerifikasi: item.saranVerifikasi,
          })),
        }),
        prisma.radarLaporan.update({
          where: { id: laporan.id },
          data: {
            status: StatusRadarLaporan.SELESAI,
            ringkasanAi: result.ringkasan,
            kajianSiapPakai: result.nasihatPembaca.map((item) => `- ${item}`).join("\n"),
            errorCode: null,
          },
        }),
      ]);
    } else {
      const result = await analisisRadar(
        key.provider,
        key.model,
        dekripsiApiKey(key.encryptedKey),
        topik,
        usable,
        previewClusters.map(({ id, label, keywords, sourceUrls }) => ({ id, label, keywords, sourceUrls })),
      );
      const sourceIdByUrl = new Map<string, string>();
      fetched.forEach((item, index) => {
        if (item.ok) {
          sourceIdByUrl.set(item.url, sources[index].id);
          sourceIdByUrl.set(item.data.url, sources[index].id);
        }
      });
      const clusterPatterns = previewClusters.flatMap((cluster) => {
        const sourceIds = [...new Set(cluster.sourceUrls.map((url) => sourceIdByUrl.get(url)).filter((id): id is string => Boolean(id)))];
        if (!sourceIds.length) return [];
        return [{
          jenis: "KLUSTER_NARASI" as const,
          judul: cluster.label,
          deskripsi: `${cluster.reason} ${sourceIds.length} sumber terhubung${cluster.keywords.length ? `; kata kunci: ${cluster.keywords.join(", ")}` : ""}. Pengelompokan eksploratif ini bukan bukti koordinasi atau kesamaan niat.`,
          confidence: Math.min(0.95, sourceIds.length / Math.max(1, usable.length)),
          sumberIds: sourceIds,
        }];
      });
      const polaFinal = [...result.pola.filter((item) => item.jenis !== "KLUSTER_NARASI"), ...clusterPatterns];
      await prisma.$transaction([
        ...result.sumber.map((item) =>
          prisma.radarSumber.updateMany({
            where: { id: item.sourceId, laporanId: laporan.id },
            data: { ringkasan: item.ringkasan },
          }),
        ),
        prisma.radarPola.createMany({
          data: polaFinal.map((item) => ({
            laporanId: laporan.id,
            jenis: item.jenis,
            judul: item.judul,
            deskripsi: item.deskripsi,
            confidence: item.confidence,
            sumberIds: item.sumberIds,
          })),
        }),
        prisma.radarLaporan.update({
          where: { id: laporan.id },
          data: {
            status: StatusRadarLaporan.SELESAI,
            ringkasanAi: result.ringkasan,
            kajianSiapPakai: result.kajian,
            errorCode: null,
          },
        }),
      ]);
    }

    return NextResponse.json({ ok: true, id: laporan.id }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "RADAR_ANALISIS_GAGAL";
    const errorCode = RADAR_ERROR[code] ? code : "RADAR_ANALISIS_GAGAL";
    console.error(`[radar] Analisis ${laporan.id} gagal (${errorCode}).`);
    await prisma.radarLaporan.update({
      where: { id: laporan.id },
      data: { status: StatusRadarLaporan.GAGAL, errorCode },
    });
    return NextResponse.json(
      { id: laporan.id, error: pesanRadar(errorCode) },
      { status: 502 },
    );
  }
}
