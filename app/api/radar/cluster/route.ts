import { NextResponse } from "next/server";
import { scrapeUrl, ScrapeError } from "@/lib/scrape";
import { getRadarAccess } from "@/lib/radar-access";
import { lewatRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

const STOPWORDS = new Set("yang dan dari untuk dengan pada dalam ini itu akan atau sebagai karena juga tidak lebih telah tentang oleh adalah dapat ada para menjadi secara ke berita agar jika saat sebuah mereka kami kita dia nya terhadap menurut serta namun".split(/\s+/));

function tokens(value: string) {
  return new Set(value.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((word) => word.length > 3 && !STOPWORDS.has(word)));
}

function similarity(left: Set<string>, right: Set<string>) {
  const intersection = [...left].filter((word) => right.has(word)).length;
  const union = new Set([...left, ...right]).size;
  return union ? intersection / union : 0;
}

export async function POST(request: Request) {
  const access = await getRadarAccess();
  if (!access.user) return NextResponse.json({ error: "Sesi tidak aktif." }, { status: 401 });
  if (!lewatRateLimit(`radar-cluster:${access.user.id}`, 4, 60_000)) return NextResponse.json({ error: "Penyusunan cluster terlalu sering. Coba lagi sebentar." }, { status: 429 });
  let body: { urls?: unknown };
  try { body = await request.json() as { urls?: unknown }; } catch { return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 }); }
  const urls = Array.isArray(body.urls) ? [...new Set(body.urls.filter((url): url is string => typeof url === "string").map((url) => url.trim()).filter(Boolean))] : [];
  if (urls.length < 2 || urls.length > 10) return NextResponse.json({ error: "Cluster membutuhkan 2 sampai 10 URL unik." }, { status: 400 });

  const fetched = await Promise.all(urls.map(async (url) => {
    try { return { ok: true as const, url, data: await scrapeUrl(url) }; }
    catch (error) { return { ok: false as const, url, errorCode: error instanceof ScrapeError ? error.code : "SCRAPE_GAGAL" }; }
  }));
  const usable = fetched.filter((item): item is Extract<typeof fetched[number], { ok: true }> => item.ok);
  const duplicateKeys = new Set<string>();
  const unique = usable.filter((item) => {
    const key = `${item.data.judul.toLowerCase().replace(/\W/g, "").slice(0, 100)}|${item.data.teks.toLowerCase().replace(/\W/g, "").slice(0, 180)}`;
    if (duplicateKeys.has(key)) return false;
    duplicateKeys.add(key); return true;
  });
  const sourceTokens = unique.map((item) => tokens(`${item.data.judul} ${item.data.teks.slice(0, 3200)}`));
  const groups: { id: string; label: string; sourceIndexes: number[]; keywords: string[] }[] = [];
  unique.forEach((item, index) => {
    const match = groups.find((group) => similarity(sourceTokens[index], tokens(group.keywords.join(" "))) >= 0.18);
    if (match) { match.sourceIndexes.push(index); match.keywords = [...new Set([...match.keywords, ...[...sourceTokens[index]].slice(0, 6)])].slice(0, 8); }
    else groups.push({ id: `cluster-${groups.length + 1}`, label: `Narasi ${groups.length + 1}`, sourceIndexes: [index], keywords: [...sourceTokens[index]].slice(0, 8) });
  });
  return NextResponse.json({
    sources: unique.map((item, index) => ({ url: item.url, title: item.data.judul, date: item.data.tanggal?.toISOString() ?? null, index })),
    failed: fetched.filter((item): item is Extract<typeof fetched[number], { ok: false }> => !item.ok).map((item) => ({ url: item.url, errorCode: item.errorCode })),
    duplicatesRemoved: usable.length - unique.length,
    clusters: groups.map((group) => ({ ...group, sourceUrls: group.sourceIndexes.map((index) => unique[index].url) })),
    method: "Kemiripan kosakata Jaccard pada judul dan cuplikan teks; ambang awal 0,18.",
  });
}
