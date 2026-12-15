import "server-only";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const BATAS_FILE = 3 * 1024 * 1024;
const BATAS_TOTAL = 4 * 1024 * 1024;
const BATAS_HALAMAN = 30;
const BATAS_TEKS = 6_500;

export class RadarUploadError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export type SumberUnggahan = {
  url: string;
  fileName: string;
  title: string;
  text: string;
};

function titleDariNamaFile(name: string) {
  return name.replace(/\.[^.]+$/, "").replace(/[<>:"/\\|?*\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 300) || "Artikel dari file";
}

async function ekstrakPdf(bytes: Uint8Array) {
  const task = getDocument({ data: bytes, isEvalSupported: false, useSystemFonts: true });
  const document = await task.promise;
  try {
    if (document.numPages > BATAS_HALAMAN) throw new RadarUploadError("RADAR_FILE_HALAMAN_BANYAK");
    const pages: string[] = [];
    for (let index = 1; index <= document.numPages; index += 1) {
      const page = await document.getPage(index);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => "str" in item ? item.str : "").join(" "));
      page.cleanup();
      if (pages.join(" ").length >= BATAS_TEKS) break;
    }
    return pages.join(" ").replace(/\s+/g, " ").trim().slice(0, BATAS_TEKS);
  } finally {
    await document.destroy();
  }
}

export async function bacaSumberUnggahan(form: FormData, urls: string[], onlyUrls = new Set(urls)): Promise<SumberUnggahan[]> {
  const raw = form.get("uploads");
  if (typeof raw !== "string" || !raw) return [];

  let descriptors: unknown;
  try {
    descriptors = JSON.parse(raw);
  } catch {
    throw new RadarUploadError("RADAR_FILE_FORMAT_INVALID");
  }
  if (!Array.isArray(descriptors) || descriptors.length > 10) throw new RadarUploadError("RADAR_FILE_FORMAT_INVALID");

  const hasil: SumberUnggahan[] = [];
  const usedUrls = new Set<string>();
  let totalBytes = 0;
  for (const [index, item] of descriptors.entries()) {
    if (!item || typeof item !== "object") throw new RadarUploadError("RADAR_FILE_FORMAT_INVALID");
    const descriptor = item as Record<string, unknown>;
    if (
      typeof descriptor.url !== "string" || !urls.includes(descriptor.url) || usedUrls.has(descriptor.url) ||
      descriptor.fileKey !== `upload-${index}`
    ) throw new RadarUploadError("RADAR_FILE_FORMAT_INVALID");
    usedUrls.add(descriptor.url);
    if (!onlyUrls.has(descriptor.url)) continue;

    const file = form.get(descriptor.fileKey);
    if (!(file instanceof File)) throw new RadarUploadError("RADAR_FILE_FORMAT_INVALID");
    if (!file.size || file.size > BATAS_FILE) throw new RadarUploadError("RADAR_FILE_SIZE");
    totalBytes += file.size;
    if (totalBytes > BATAS_TOTAL) throw new RadarUploadError("RADAR_FILE_SIZE");

    const name = file.name.slice(0, 180);
    const extension = name.toLowerCase().split(".").pop();
    const bytes = new Uint8Array(await file.arrayBuffer());
    let text: string;
    if (extension === "pdf") {
      if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") throw new RadarUploadError("RADAR_FILE_INVALID");
      try {
        text = await ekstrakPdf(bytes);
      } catch (error) {
        if (error instanceof RadarUploadError) throw error;
        throw new RadarUploadError("RADAR_FILE_INVALID");
      }
    } else if (extension === "txt") {
      try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(bytes).replace(/\s+/g, " ").trim().slice(0, BATAS_TEKS);
      } catch {
        throw new RadarUploadError("RADAR_FILE_INVALID");
      }
    } else {
      throw new RadarUploadError("RADAR_FILE_TYPE");
    }

    if (text.length < 120) throw new RadarUploadError("RADAR_FILE_TEXT_SHORT");
    hasil.push({ url: descriptor.url, fileName: name, title: titleDariNamaFile(name), text });
  }
  return hasil;
}
