import { NextResponse } from "next/server";
import * as cheerio from "cheerio";
import { getRadarAccess } from "@/lib/radar-access";
import { lewatRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

type Candidate = { title: string; url: string; publishedAt: string | null; source: string | null };

function clean(value: string | undefined) {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

export async function GET(request: Request) {
  const access = await getRadarAccess();
  if (!access.user) return NextResponse.json({ error: "Sesi tidak aktif." }, { status: 401 });
  if (!lewatRateLimit(`radar-discover:${access.user.id}`, 8, 60_000)) {
    return NextResponse.json({ error: "Pencarian terlalu sering. Coba lagi sebentar." }, { status: 429 });
  }

  const query = clean(new URL(request.url).searchParams.get("q") ?? "");
  if (!query || query.length > 160) return NextResponse.json({ error: "Isu pencarian wajib diisi (maksimal 160 karakter)." }, { status: 400 });

  const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=id&gl=ID&ceid=ID:id`;
  try {
    const response = await fetch(rssUrl, { signal: AbortSignal.timeout(8_000), headers: { accept: "application/rss+xml, application/xml" }, cache: "no-store" });
    if (!response.ok) throw new Error(`RSS ${response.status}`);
    const xml = await response.text();
    const $ = cheerio.load(xml, { xmlMode: true });
    const seen = new Set<string>();
    const items: Candidate[] = [];
    $("item").each((_, element) => {
      if (items.length >= 10) return;
      const url = clean($(element).find("link").first().text());
      if (!/^https?:\/\//i.test(url) || seen.has(url)) return;
      const title = clean($(element).find("title").first().text());
      if (!title) return;
      seen.add(url);
      items.push({ title: title.slice(0, 300), url, publishedAt: clean($(element).find("pubDate").first().text()) || null, source: clean($(element).find("source").first().text()) || null });
    });
    return NextResponse.json({ query, items });
  } catch (error) {
    console.error("[radar/discover] gagal mengambil RSS", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Sumber berita belum dapat diambil. Coba lagi sebentar." }, { status: 502 });
  }
}
