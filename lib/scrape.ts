import "server-only";
import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import type { LookupFunction } from "node:net";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import * as cheerio from "cheerio";

const BATAS_BYTE = 1_000_000;
const BATAS_TEKS = 6_500;
const BATAS_REDIRECT = 3;
const TIMEOUT_MS = 8_000;

const ipTerlarang = new BlockList();
for (const subnet of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  ipTerlarang.addSubnet(subnet[0], subnet[1], "ipv4");
}
for (const subnet of [
  ["::", 128],
  ["::1", 128],
  ["::ffff:0:0", 96],
  ["64:ff9b:1::", 48],
  ["100::", 64],
  ["2001:db8::", 32],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const) {
  ipTerlarang.addSubnet(subnet[0], subnet[1], "ipv6");
}

export class ScrapeError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export type HasilScrape = {
  url: string;
  judul: string;
  tanggal: Date | null;
  teks: string;
};

async function alamatPublik(hostname: string) {
  const ipLiteral = isIP(hostname);
  const addresses = ipLiteral
    ? [{ address: hostname, family: ipLiteral }]
    : await lookup(hostname, { all: true, verbatim: true });
  if (!addresses.length) throw new ScrapeError("SCRAPE_URL_INVALID");

  for (const address of addresses) {
    const tipe = address.family === 6 ? "ipv6" : "ipv4";
    if (ipTerlarang.check(address.address, tipe)) {
      throw new ScrapeError("SCRAPE_URL_INVALID");
    }
  }
  return addresses[0];
}

function validasiUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new ScrapeError("SCRAPE_URL_INVALID");
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    (url.port && url.port !== "80" && url.port !== "443") ||
    url.hostname.endsWith(".localhost") ||
    url.hostname.endsWith(".local") ||
    (!url.hostname.includes(".") && !isIP(url.hostname))
  ) {
    throw new ScrapeError("SCRAPE_URL_INVALID");
  }
  url.hash = "";
  return url;
}

async function ambilHtml(url: URL, redirectKe = 0): Promise<{ url: URL; html: string }> {
  const alamat = await alamatPublik(url.hostname);
  const request = url.protocol === "https:" ? httpsRequest : httpRequest;
  const pinnedLookup = ((
    _hostname: string,
    _options: object,
    callback: (error: NodeJS.ErrnoException | null, address: string, family: number) => void,
  ) => callback(null, alamat.address, alamat.family)) as LookupFunction;

  return new Promise((resolve, reject) => {
    const req = request(
      url,
      {
        method: "GET",
        lookup: pinnedLookup,
        maxHeaderSize: 16_384,
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: {
          accept: "text/html,application/xhtml+xml;q=0.9",
          "accept-encoding": "identity",
          "user-agent": "info-Marhaen-Radar/1.0 (+public news analysis)",
        },
      },
      (response) => {
        const status = response.statusCode ?? 0;
        if (status >= 300 && status < 400 && response.headers.location) {
          response.resume();
          if (redirectKe >= BATAS_REDIRECT) {
            reject(new ScrapeError("SCRAPE_REDIRECT_LIMIT"));
            return;
          }
          let next: URL;
          try {
            next = validasiUrl(new URL(response.headers.location, url).toString());
          } catch {
            reject(new ScrapeError("SCRAPE_URL_INVALID"));
            return;
          }
          void ambilHtml(next, redirectKe + 1).then(resolve, reject);
          return;
        }
        if (status < 200 || status >= 300) {
          response.resume();
          reject(new ScrapeError(
            status === 401 || status === 403 ? "SCRAPE_AKSES_DITOLAK"
              : status === 402 || status === 451 ? "SCRAPE_AKSES_TERBATAS"
                : status === 404 || status === 410 ? "SCRAPE_TIDAK_DITEMUKAN"
                  : status === 429 ? "SCRAPE_RATE_LIMIT" : "SCRAPE_GAGAL",
          ));
          return;
        }

        const contentType = response.headers["content-type"] ?? "";
        if (!/^(text\/html|application\/xhtml\+xml)(?:;|$)/i.test(contentType)) {
          response.resume();
          reject(new ScrapeError("SCRAPE_TIPE_TIDAK_DIDUKUNG"));
          return;
        }
        const contentLength = Number(response.headers["content-length"] ?? 0);
        if (contentLength > BATAS_BYTE) {
          response.destroy();
          reject(new ScrapeError("SCRAPE_TANGGAPAN_BESAR"));
          return;
        }

        const chunks: Buffer[] = [];
        let total = 0;
        response.on("data", (chunk: Buffer) => {
          total += chunk.length;
          if (total > BATAS_BYTE) {
            response.destroy(new ScrapeError("SCRAPE_TANGGAPAN_BESAR"));
            return;
          }
          chunks.push(chunk);
        });
        response.on("end", () => {
          resolve({ url, html: Buffer.concat(chunks).toString("utf8") });
        });
        response.on("error", reject);
      },
    );
    req.on("error", (error) => {
      reject(
        error.name === "TimeoutError" || error.name === "AbortError"
          ? new ScrapeError("SCRAPE_TIMEOUT")
          : error instanceof ScrapeError
            ? error
            : new ScrapeError("SCRAPE_GAGAL"),
      );
    });
    req.end();
  });
}

export async function scrapeUrl(raw: string): Promise<HasilScrape> {
  const input = validasiUrl(raw);
  const { url, html } = await ambilHtml(input);
  const $ = cheerio.load(html);
  $("script, style, noscript, svg, nav, footer, header, form, iframe, aside").remove();

  const judul =
    $("meta[property='og:title']").attr("content")?.trim() ||
    $("meta[name='title']").attr("content")?.trim() ||
    $("title").first().text().trim() ||
    "Tanpa judul";
  const tanggalRaw =
    $("meta[property='article:published_time']").attr("content") ||
    $("meta[name='pubdate']").attr("content") ||
    $("meta[name='date']").attr("content") ||
    $("time[datetime]").first().attr("datetime");
  const parsedDate = tanggalRaw ? new Date(tanggalRaw) : null;
  const tanggal = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null;
  const kandidat = $("article, main").toArray().map((element) =>
    $(element).text().replace(/\s+/g, " ").trim(),
  );
  const teks = (kandidat.sort((a, b) => b.length - a.length)[0] || $("body").text())
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, BATAS_TEKS);
  if (teks.length < 120) throw new ScrapeError("SCRAPE_KONTEN_TIPIS");

  return { url: url.toString(), judul: judul.slice(0, 500), tanggal, teks };
}
