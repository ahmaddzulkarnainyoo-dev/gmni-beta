import { NextResponse } from "next/server";
import { scrapeUrl, ScrapeError } from "@/lib/scrape";
import { getRadarAccess } from "@/lib/radar-access";
import { lewatRateLimit } from "@/lib/rate-limit";
import { bacaSumberUnggahan, RadarUploadError } from "@/lib/radar-upload";
import { pesanRadar } from "@/lib/radar-errors";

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

function urlKey(value: string) {
  try {
    const url = new URL(value);
    url.hash = "";
    url.hostname = url.hostname.toLowerCase();
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_.+|fbclid|gclid|mc_cid|mc_eid|ref)$/i.test(key)) url.searchParams.delete(key);
    }
    url.searchParams.sort();
    url.pathname = url.pathname.replace(/\/+$/, "") || "/";
    return url.toString();
  } catch {
    return value.trim().replace(/#.*$/, "").replace(/\/+$/, "").toLowerCase();
  }
}

function textKey(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

function similarNews(left: { data: { judul: string; teks: string } }, right: { data: { judul: string; teks: string } }) {
  const headlineSame = textKey(left.data.judul) === textKey(right.data.judul);
  const bodySimilarity = similarity(tokens(left.data.teks.slice(0, 6_500)), tokens(right.data.teks.slice(0, 6_500)));
  return (headlineSame && bodySimilarity >= 0.72) || bodySimilarity >= 0.94;
}

export async function POST(request: Request) {
  const access = await getRadarAccess();
  if (!access.user) return NextResponse.json({ error: "Sesi tidak aktif." }, { status: 401 });
  if (!lewatRateLimit(`radar-cluster:${access.user.id}`, 4, 60_000)) return NextResponse.json({ error: "Penyusunan cluster terlalu sering. Coba lagi sebentar." }, { status: 429 });
  let body: { urls?: unknown };
  let uploadForm: FormData | null = null;
  try {
    if (request.headers.get("content-type")?.includes("multipart/form-data")) {
      uploadForm = await request.formData();
      const rawUrls = uploadForm.get("urls");
      body = { urls: typeof rawUrls === "string" ? JSON.parse(rawUrls) : [] };
    } else body = await request.json() as { urls?: unknown };
  } catch (error) {
    const errorCode = error instanceof RadarUploadError ? error.code : null;
    return NextResponse.json({ error: errorCode ? pesanRadar(errorCode) : "Format permintaan tidak valid." }, { status: 400 });
  }
  const urls = Array.isArray(body.urls) ? [...new Set(body.urls.filter((url): url is string => typeof url === "string").map((url) => url.trim()).filter(Boolean))] : [];
  if (urls.length < 2 || urls.length > 10) return NextResponse.json({ error: "Cluster membutuhkan 2 sampai 10 URL unik." }, { status: 400 });

  const fetched = await Promise.all(urls.map(async (url) => {
    try { return { ok: true as const, url, data: await scrapeUrl(url), fileName: null as string | null }; }
    catch (error) {
      return { ok: false as const, url, errorCode: error instanceof ScrapeError ? error.code : "SCRAPE_GAGAL" };
    }
  }));
  if (uploadForm) {
    try {
      const uploads = await bacaSumberUnggahan(uploadForm, urls, new Set(fetched.filter((item) => !item.ok).map((item) => item.url)));
      const uploadsByUrl = new Map(uploads.map((upload) => [upload.url, upload]));
      for (let index = 0; index < fetched.length; index += 1) {
        const item = fetched[index];
        const upload = !item.ok ? uploadsByUrl.get(item.url) : undefined;
        if (upload && !item.ok) fetched[index] = { ok: true as const, url: item.url, data: { url: item.url, judul: upload.title, tanggal: null, teks: upload.text }, fileName: upload.fileName };
      }
    } catch (error) {
      const errorCode = error instanceof RadarUploadError ? error.code : null;
      return NextResponse.json({ error: errorCode ? pesanRadar(errorCode) : "Format permintaan tidak valid." }, { status: 400 });
    }
  }
  const usable = fetched.filter((item): item is Extract<typeof fetched[number], { ok: true }> => item.ok);
  const seenUrls = new Set<string>();
  const unique: typeof usable = [];
  for (const item of usable) {
    const keys = new Set([urlKey(item.url), urlKey(item.data.url)]);
    if ([...keys].some((key) => seenUrls.has(key)) || unique.some((candidate) => similarNews(item, candidate))) continue;
    keys.forEach((key) => seenUrls.add(key));
    unique.push(item);
  }
  const sourceTokens = unique.map((item) => tokens(`${item.data.judul} ${item.data.teks.slice(0, 3200)}`));
  const parent = unique.map((_, index) => index);
  const rootOf = (index: number): number => parent[index] === index ? index : (parent[index] = rootOf(parent[index]));
  const edges: { left: number; right: number; score: number; keywords: string[] }[] = [];
  for (let left = 0; left < unique.length; left += 1) {
    for (let right = left + 1; right < unique.length; right += 1) {
      const score = similarity(sourceTokens[left], sourceTokens[right]);
      if (score < 0.18) continue;
      parent[rootOf(right)] = rootOf(left);
      edges.push({ left, right, score, keywords: [...sourceTokens[left]].filter((word) => sourceTokens[right].has(word)) });
    }
  }
  const components = new Map<number, number[]>();
  unique.forEach((_, index) => {
    const root = rootOf(index);
    components.set(root, [...(components.get(root) ?? []), index]);
  });
  const groups = [...components.values()].map((sourceIndexes, index) => {
    const links = edges.filter((edge) => sourceIndexes.includes(edge.left) && sourceIndexes.includes(edge.right));
    const counts = new Map<string, number>();
    links.forEach((link) => link.keywords.forEach((word) => counts.set(word, (counts.get(word) ?? 0) + 1)));
    const keywords = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8).map(([word]) => word);
    if (sourceIndexes.length === 1) keywords.push(...[...sourceTokens[sourceIndexes[0]]].filter((word) => !keywords.includes(word)).slice(0, 8));
    const strongest = Math.max(0, ...links.map((link) => link.score));
    return {
      id: `cluster-${index + 1}`,
      label: `Narasi ${index + 1}`,
      sourceIndexes,
      keywords,
      reason: links.length
        ? `Terhubung melalui ${links.length} pasangan artikel; kemiripan Jaccard tertinggi ${strongest.toFixed(2)}${keywords.length ? ` pada kata: ${keywords.slice(0, 4).join(", ")}` : ""}. Komponen dapat tersambung transitif; ini bukan bukti framing yang sama.`
        : "Belum ada pasangan artikel lain yang melewati ambang kemiripan kosakata; sumber ditampilkan sendiri.",
    };
  });
  return NextResponse.json({
    sources: unique.map((item, index) => ({ url: item.url, title: item.data.judul, date: item.data.tanggal?.toISOString() ?? null, fileName: item.fileName, index })),
    failed: fetched.filter((item): item is Extract<typeof fetched[number], { ok: false }> => !item.ok).map((item) => ({ url: item.url, errorCode: item.errorCode })),
    duplicatesRemoved: usable.length - unique.length,
    clusters: groups.map((group) => ({ ...group, sourceUrls: group.sourceIndexes.map((index) => unique[index].url) })),
    method: "Deduplikasi URL kanonis (termasuk parameter pelacak), lalu kemiripan isi dan komponen pasangan Jaccard >= 0,18 pada judul serta cuplikan 3.200 karakter. Hubungan transitif hanya alat eksplorasi, bukan bukti framing atau koordinasi.",
  });
}
