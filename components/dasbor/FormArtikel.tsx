"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { htmlKeMd, mdKeHtml } from "@/lib/markdown";
import { idYoutube } from "@/lib/editor-util";
import { PanelPengaturan } from "@/components/dasbor/PanelPengaturan";
import type { StatusArtikel, VisibilitasPenulis } from "@prisma/client";

/**
 * Pembungkus aman konversi Markdown: bila parser melempar pada input
 * tertentu, kembalikan fallback (bukan crash render / boundary global).
 */
function mdKeHtmlAman(md: string): string {
  try {
    return mdKeHtml(md);
  } catch {
    return md;
  }
}

function htmlKeMdAman(html: string): string {
  try {
    return htmlKeMd(html);
  } catch {
    return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  }
}

type KategoriOpsi = { id: string; nama: string; slug: string; isTetap: boolean };
type TagOpsi = { id: string; nama: string; slug: string };

type DataArtikelEdit = {
  id: string;
  judul: string;
  ringkasan: string | null;
  konten: string;
  kategoriId: string;
  visibilitasPenulis: VisibilitasPenulis;
  namaTampilanKustom: string | null;
  gambarUtama?: string | null;
  status: StatusArtikel;
  tagIds: string[];
};

type StatusSimpan = "menunggu" | "menyimpan" | "tersimpan" | "gagal";
type StatusSimpanLokal = "siap" | "menyimpan" | "tersimpan" | "gagal";
type FormatMarkdown = {
  label: string;
  awalan: string;
  akhiran?: string;
  contoh: string;
  blok?: boolean;
  pemisah?: boolean;
};
type DataDraf = {
  judul: string;
  ringkasan: string;
  konten: string;
  gambarUtama: string | null;
  kategoriId: string;
  tagIds: string[];
  visibilitas: VisibilitasPenulis;
  namaSamaran: string;
};

function bacaDraf(kunci: string, kategori: KategoriOpsi[]): Partial<DataDraf> | null {
  try {
    const tersimpan = window.localStorage.getItem(kunci);
    if (!tersimpan) return null;
    const draf = JSON.parse(tersimpan) as Partial<DataDraf>;
    return {
      ...(typeof draf.judul === "string" ? { judul: draf.judul } : {}),
      ...(typeof draf.ringkasan === "string" ? { ringkasan: draf.ringkasan } : {}),
      ...(typeof draf.konten === "string" ? { konten: draf.konten } : {}),
      ...(typeof draf.gambarUtama === "string" || draf.gambarUtama === null ? { gambarUtama: draf.gambarUtama } : {}),
      ...(typeof draf.kategoriId === "string" && kategori.some((item) => item.id === draf.kategoriId) ? { kategoriId: draf.kategoriId } : {}),
      ...(Array.isArray(draf.tagIds) ? { tagIds: draf.tagIds.filter((id): id is string => typeof id === "string") } : {}),
      ...(draf.visibilitas === "ASLI" || draf.visibilitas === "SAMARAN" || draf.visibilitas === "REDAKSI" ? { visibilitas: draf.visibilitas } : {}),
      ...(typeof draf.namaSamaran === "string" ? { namaSamaran: draf.namaSamaran } : {}),
    };
  } catch {
    return null;
  }
}

const PILIHAN_VISIBILITAS: Array<{ nilai: VisibilitasPenulis; label: string; bantu: string }> = [
  {
    nilai: "ASLI",
    label: "Nama Asli",
    bantu: "Nama terhubung ke profil kader Anda.",
  },
  {
    nilai: "SAMARAN",
    label: "Nama Samaran",
    bantu: "Identitas dilindungi dan dikecualikan dari leaderboard.",
  },
  {
    nilai: "REDAKSI",
    label: "Atas Nama Redaksi",
    bantu: "Ditulis atas nama redaksi info Marhaen.",
  },
];

/** Format Markdown yang tersedia di toolbar editor. */
const FORMAT_MD: FormatMarkdown[] = [
  { awalan: "**", akhiran: "**", label: "Tebal", contoh: "teks" },
  { awalan: "_", akhiran: "_", label: "Miring", contoh: "teks" },
  { awalan: "## ", label: "H2", contoh: "Judul bagian", blok: true },
  { awalan: "- ", label: "Daftar", contoh: "Item daftar", blok: true },
  { awalan: "> ", label: "Kutipan", contoh: "Kutipan", blok: true },
  { awalan: "\n\n---\n\n", label: "Pemisah", contoh: "", pemisah: true },
];

/** Editor artikel Markdown + pratinjau (mode buat & mode edit). */
export function FormArtikel({
  kategori,
  tags,
  buat = true,
  artikel,
  pemilikId,
}: {
  kategori: KategoriOpsi[];
  tags: TagOpsi[];
  buat?: boolean;
  artikel?: DataArtikelEdit;
  pemilikId: string;
}) {
  const router = useRouter();
  const kunciDraf = `info-marhaen:draf:${pemilikId}:${artikel?.id ?? "baru"}`;
  const [drafAwal] = useState<Partial<DataDraf> | null>(() => bacaDraf(kunciDraf, kategori));
  const [judul, setJudul] = useState(drafAwal?.judul ?? artikel?.judul ?? "");
  const [ringkasan, setRingkasan] = useState(drafAwal?.ringkasan ?? artikel?.ringkasan ?? "");
  const [konten, setKonten] = useState(() => drafAwal?.konten ?? (artikel ? htmlKeMdAman(artikel.konten) : ""));
  const [kategoriId, setKategoriId] = useState(drafAwal?.kategoriId ?? artikel?.kategoriId ?? kategori[0]?.id ?? "");
  const [tagIds, setTagIds] = useState<string[]>(drafAwal?.tagIds ?? artikel?.tagIds ?? []);
  const [visibilitas, setVisibilitas] = useState<VisibilitasPenulis>(
    drafAwal?.visibilitas ?? artikel?.visibilitasPenulis ?? "ASLI",
  );
  const [namaSamaran, setNamaSamaran] = useState(drafAwal?.namaSamaran ?? artikel?.namaTampilanKustom ?? "");
  const [ajukan, setAjukan] = useState(false);
  const [pratinjau, setPratinjau] = useState(false);
  const [pratinjauLangsung, setPratinjauLangsung] = useState(false);
  const [modeVisual, setModeVisual] = useState(false);
  const [memuat, setMemuat] = useState(false);
  const [eror, setEror] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(() => (drafAwal ? "Draf lokal dipulihkan dari perangkat ini." : null));
  const [unggahGambar, setUnggahGambar] = useState(false);
  const [unggahCoverArtikel, setUnggahCoverArtikel] = useState(false);
  const [gambarUtama, setGambarUtama] = useState(drafAwal?.gambarUtama ?? artikel?.gambarUtama ?? "");
  const [panel, setPanel] = useState(false);
  const [fokus, setFokus] = useState(false);
  const [seretGambar, setSeretGambar] = useState(false);
  const [statusSimpan, setStatusSimpan] = useState<StatusSimpan>("menunggu");
  const [statusSimpanLokal, setStatusSimpanLokal] = useState<StatusSimpanLokal>("siap");
  const [artikelId, setArtikelId] = useState(artikel?.id ?? "");
  const autosaveSiap = useRef(false);
  const kontenRef = useRef<HTMLTextAreaElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const ringkasanRef = useRef<HTMLTextAreaElement>(null);
  const unggahGambarRef = useRef<HTMLInputElement>(null);
  const unggahCoverArtikelRef = useRef<HTMLInputElement>(null);
  const rentangKursorRef = useRef<{ awal: number; akhir: number } | null>(null);
  const rentangVisualRef = useRef<Range | null>(null);
  const kontenNilaiRef = useRef(konten);

  const pratinjauHtml = useMemo(() => mdKeHtmlAman(konten), [konten]);
  const pratinjauGambarHtml = useMemo(
    () => (pratinjauHtml.match(/<figure class="konten-gambar">[\s\S]*?<\/figure>/g) ?? []).join(""),
    [pratinjauHtml],
  );
  const statistik = useMemo(() => {
    const teks = konten.replace(/[#>*_`\[\]()!-]/g, " ").replace(/\s+/g, " ").trim();
    const kata = teks ? teks.split(" ").length : 0;
    const kalimat = teks ? Math.max(1, teks.split(/[.!?]+/).filter(Boolean).length) : 0;
    const rataKata = kalimat ? kata / kalimat : 0;
    return {
      kata,
      rataKata,
      label: kata === 0 ? "Belum ada data" : rataKata <= 20 ? "Mudah diikuti" : rataKata <= 28 ? "Cukup padat" : "Perlu dipecah",
    };
  }, [konten]);
  const slugPreview = judul.trim().toLowerCase().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").slice(0, 80) || "judul-artikel";
  const labelStatusSimpan =
    statusSimpan === "menyimpan"
      ? "Menyimpan ke akun…"
      : statusSimpan === "tersimpan"
        ? "Draf tersimpan di akun"
        : statusSimpan === "gagal"
          ? statusSimpanLokal === "tersimpan"
            ? "Gagal ke akun; aman di perangkat"
            : "Gagal menyimpan"
          : statusSimpanLokal === "menyimpan"
            ? "Menyimpan di perangkat…"
            : statusSimpanLokal === "tersimpan"
              ? "Tersimpan di perangkat"
              : statusSimpanLokal === "gagal"
                ? "Gagal menyimpan di perangkat"
                : "Belum ada perubahan";

  useEffect(() => {
    autosaveSiap.current = true;
  }, []);

  const dataDraf = useMemo<DataDraf>(() => ({
    judul,
    ringkasan,
    konten,
    gambarUtama: gambarUtama || null,
    kategoriId,
    tagIds,
    visibilitas,
    namaSamaran,
  }), [judul, ringkasan, konten, gambarUtama, kategoriId, tagIds, visibilitas, namaSamaran]);

  useEffect(() => {
    if (!autosaveSiap.current) return;
    setStatusSimpanLokal("menyimpan");
    const timer = window.setTimeout(() => {
      try { window.localStorage.setItem(kunciDraf, JSON.stringify({ ...dataDraf, disimpanAt: new Date().toISOString() })); setStatusSimpanLokal("tersimpan"); }
      catch { setStatusSimpanLokal("gagal"); }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [dataDraf, kunciDraf]);

  useEffect(() => {
    if (!autosaveSiap.current) return;
    setStatusSimpan("menunggu");
    if (!kategoriId) return;
    if (!artikelId && !judul.trim() && !ringkasan.trim() && !konten.trim()) return;
    const timer = window.setTimeout(async () => {
      setStatusSimpan("menyimpan");
      try {
        const res = await fetch("/api/artikel/draf", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: artikelId || undefined, ...dataDraf }) });
        const hasil = (await res.json()) as { ok?: boolean; id?: string };
        if (!res.ok || !hasil.ok) throw new Error("autosave");
        if (hasil.id && !artikelId) setArtikelId(hasil.id);
        setStatusSimpan("tersimpan");
      } catch { setStatusSimpan("gagal"); }
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [dataDraf, artikelId, kategoriId, judul, ringkasan, konten, kunciDraf]);

  useEffect(() => {
    const textarea = ringkasanRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [ringkasan]);

  useEffect(() => {
    if (!modeVisual || !visualRef.current) return;
    visualRef.current.innerHTML = pratinjauHtml;
  }, [modeVisual]);

  function sisip(teks: string) {
    const nilai = kontenNilaiRef.current;
    perbaruiKonten(nilai.length === 0 ? teks : `${nilai}\n\n${teks}`);
    setPratinjau(false);
  }

  function perbaruiKonten(nilai: string) {
    kontenNilaiRef.current = nilai;
    setKonten(nilai);
  }

  function ambilRentangKursor() {
    const ta = kontenRef.current;
    const rentang = ta
      ? { awal: ta.selectionStart, akhir: ta.selectionEnd }
      : { awal: kontenNilaiRef.current.length, akhir: kontenNilaiRef.current.length };
    rentangKursorRef.current = rentang;
    return rentang;
  }

  function gantiRentang(
    awal: number,
    akhir: number,
    teksBaru: string,
    seleksiAwal: number,
    seleksiAkhir: number,
  ) {
    const nilai = kontenNilaiRef.current;
    const awalAman = Math.min(awal, nilai.length);
    const akhirAman = Math.max(awalAman, Math.min(akhir, nilai.length));
    perbaruiKonten(`${nilai.slice(0, awalAman)}${teksBaru}${nilai.slice(akhirAman)}`);
    setPratinjau(false);
    const rentangBerikutnya = {
      awal: awalAman + seleksiAwal,
      akhir: awalAman + seleksiAkhir,
    };
    rentangKursorRef.current = rentangBerikutnya;
    requestAnimationFrame(() => {
      const ta = kontenRef.current;
      ta?.focus({ preventScroll: true });
      ta?.setSelectionRange(rentangBerikutnya.awal, rentangBerikutnya.akhir);
    });
  }

  function formatMarkdown(format: FormatMarkdown) {
    if (modeVisual && visualRef.current) {
      visualRef.current.focus({ preventScroll: true });
      if (rentangVisualRef.current) {
        const seleksi = window.getSelection();
        seleksi?.removeAllRanges();
        seleksi?.addRange(rentangVisualRef.current);
      }
      if (format.label === "Tebal") document.execCommand("bold");
      else if (format.label === "Miring") document.execCommand("italic");
      else if (format.label === "Kutipan") document.execCommand("formatBlock", false, "blockquote");
      else if (format.label === "H2") document.execCommand("formatBlock", false, "h2");
      else if (format.label === "Daftar") document.execCommand("insertUnorderedList");
      const html = visualRef.current.innerHTML;
      perbaruiKonten(htmlKeMdAman(html));
      return;
    }
    // On touch devices, tapping the toolbar can blur the textarea before the
    // click handler runs. Keep formatting anchored to the last known selection.
    const rentang = rentangKursorRef.current ?? ambilRentangKursor();
    const awal = rentang.awal;
    const akhir = rentang.akhir;
    const nilai = kontenNilaiRef.current;
    const terpilih = nilai.slice(awal, akhir);

    if (format.pemisah) {
      const posisi = awal;
      gantiRentang(posisi, posisi, "\n\n---\n\n", 7, 7);
      return;
    }

    if (!format.blok) {
      const isi = terpilih || format.contoh;
      const teksBaru = `${format.awalan}${isi}${format.akhiran ?? ""}`;
      const seleksiAwal = format.awalan.length;
      const seleksiAkhir = seleksiAwal + isi.length;
      gantiRentang(awal, akhir, teksBaru, seleksiAwal, seleksiAkhir);
      return;
    }

    const awalBaris = nilai.lastIndexOf("\n", Math.max(0, awal - 1)) + 1;
    let akhirBaris = nilai.indexOf("\n", akhir);
    if (akhirBaris === -1) akhirBaris = nilai.length;
    const barisTerpilih = nilai.slice(awalBaris, akhirBaris);
    const isi = barisTerpilih || format.contoh;
    const teksBaru = isi
      .split("\n")
      .map((baris) => `${format.awalan}${baris}`)
      .join("\n");
    const seleksiAwal = format.awalan.length;
    const seleksiAkhir = teksBaru.length;
    gantiRentang(awalBaris, akhirBaris, teksBaru, seleksiAwal, seleksiAkhir);
  }

  function tanganiShortcut(e: React.KeyboardEvent<HTMLElement>) {
    if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
    const format = e.key.toLowerCase() === "b"
      ? FORMAT_MD.find((item) => item.label === "Tebal")
      : e.key.toLowerCase() === "i"
        ? FORMAT_MD.find((item) => item.label === "Miring")
        : undefined;
    if (!format) return;
    e.preventDefault();
    formatMarkdown(format);
  }

  /** Sisip teks Markdown tepat pada kursor textarea isi artikel. */
  function sisipKursor(teks: string, rentang?: { awal: number; akhir: number }) {
    if (modeVisual && visualRef.current) {
      visualRef.current.focus({ preventScroll: true });
      document.execCommand("insertHTML", false, mdKeHtmlAman(teks));
      perbaruiKonten(htmlKeMdAman(visualRef.current.innerHTML));
      return;
    }
    const ta = kontenRef.current;
    if (!ta) {
      sisip(teks);
      return;
    }
    const nilai = kontenNilaiRef.current;
    const rentangSisip = rentang ?? rentangKursorRef.current ?? {
      awal: ta.selectionStart ?? nilai.length,
      akhir: ta.selectionEnd ?? nilai.length,
    };
    const awal = Math.min(rentangSisip.awal, nilai.length);
    const akhir = Math.max(awal, Math.min(rentangSisip.akhir, nilai.length));
    const hasil = {
      nilai: `${nilai.slice(0, awal)}${teks}${nilai.slice(akhir)}`,
      posisi: awal + teks.length,
    };
    perbaruiKonten(hasil.nilai);
    setPratinjau(false);
    rentangKursorRef.current = { awal: hasil.posisi, akhir: hasil.posisi };
    requestAnimationFrame(() => {
      ta.focus({ preventScroll: true });
      ta.setSelectionRange(hasil.posisi, hasil.posisi);
    });
  }

  /** Unggah gambar cover artikel (maks 2 MB) lalu simpan ke state gambarUtama. */
  async function handleUnggahCoverArtikel(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUnggahCoverArtikel(true);
    setEror(null);
    setInfo(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("jenis", "artikel");
      const res = await fetch("/api/media", { method: "POST", body: fd });
      const data = (await res.json()) as { ok?: boolean; url?: string; error?: string };
      if (!res.ok || !data.ok || !data.url) {
        setEror(data.error ?? "Upload gambar cover gagal. Coba gambar lain (maks 2 MB).");
        return;
      }
      setGambarUtama(data.url);
      setInfo("Gambar cover berhasil diunggah.");
    } catch {
      setEror("Tidak dapat menghubungi server untuk upload gambar cover.");
    } finally {
      setUnggahCoverArtikel(false);
    }
  }

  /** Unggah gambar isi artikel (maks 2 MB) lalu sisip Markdown pada kursor. */
  async function unggahFileKonten(
    files: File[],
    rentang: { awal: number; akhir: number },
  ) {
    if (files.length === 0) return;
    setUnggahGambar(true);
    setEror(null);
    setInfo(null);
    const markdown: string[] = [];
    const gagal: string[] = [];
    try {
      for (const file of files) {
        try {
          const fd = new FormData();
          fd.append("file", file);
          fd.append("jenis", "artikel");
          const res = await fetch("/api/media", { method: "POST", body: fd });
          const data = (await res.json()) as { ok?: boolean; url?: string; error?: string };
          if (!res.ok || !data.ok || !data.url) {
            gagal.push(data.error ?? `${file.name}: upload gagal.`);
            continue;
          }
          const alt = file.name
            .replace(/\.[a-z0-9]+$/i, "")
            .replace(/[\[\]\\\r\n]/g, " ")
            .trim() || "Gambar";
          markdown.push(`![${alt}](${data.url})`);
        } catch {
          gagal.push(`${file.name}: tidak dapat menghubungi server untuk upload.`);
        }
      }

      if (markdown.length > 0) {
        sisipKursor(
          `\n${markdown.join("\n\n")}\n`,
          rentangKursorRef.current ?? rentang,
        );
        setInfo(`${markdown.length} gambar tersisip ke isi artikel.`);
      }
      if (gagal.length > 0) setEror(gagal.join(" "));
    } finally {
      setUnggahGambar(false);
    }
  }

  function unggahGambarKonten(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    void unggahFileKonten(
      files.filter((file) => file.type.startsWith("image/")),
      rentangKursorRef.current ?? ambilRentangKursor(),
    );
  }

  function tanganiPaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    const files = Array.from(e.clipboardData.files).filter((file) => file.type.startsWith("image/"));
    if (files.length === 0) return;
    e.preventDefault();
    void unggahFileKonten(files, ambilRentangKursor());
  }

  function tanganiDrop(e: React.DragEvent<HTMLTextAreaElement>) {
    setSeretGambar(false);
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files).filter((file) => file.type.startsWith("image/"));
    if (files.length === 0) {
      setEror("Hanya gambar yang dapat disisipkan ke isi tulisan.");
      setInfo(null);
      return;
    }
    void unggahFileKonten(files, ambilRentangKursor());
  }

  /** Sisip video YouTube berupa token :::youtube <ID>::: pada kursor. */
  function sisipVideo() {
    const masukan = window.prompt(
      "Tempel URL atau ID video YouTube:",
      "https://www.youtube.com/watch?v=",
    );
    if (!masukan) return;
    const id = idYoutube(masukan);
    if (!id) {
      setEror("URL/ID video YouTube tidak dikenali.");
      return;
    }
    sisipKursor(`\n:::youtube ${id}:::\n`);
    setEror(null);
    setInfo("Sisipan video YouTube ditambahkan.");
  }

  /** Sisip tautan pada teks yang sedang dipilih atau dengan label bawaan. */
  function sisipTautan() {
    if (modeVisual && visualRef.current) {
      const masukanUrl = window.prompt("Tempel URL tautan:", "https://");
      if (!masukanUrl) return;
      const url = masukanUrl.trim();
      if (!/^(https?:\/\/|\/)/i.test(url) || /^(javascript|data|vbscript):/i.test(url)) {
        setEror("URL tautan harus berupa http(s) atau path internal yang aman.");
        return;
      }
      visualRef.current.focus({ preventScroll: true });
      if (rentangVisualRef.current) {
        const seleksi = window.getSelection();
        seleksi?.removeAllRanges();
        seleksi?.addRange(rentangVisualRef.current);
      }
      const seleksi = window.getSelection();
      if (seleksi?.toString().trim()) {
        document.execCommand("createLink", false, url);
      } else {
        const label = window.prompt("Teks tautan:", "Baca selengkapnya")?.trim();
        if (!label) return;
        const labelAman = label.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        document.execCommand("insertHTML", false, `<a href="${url.replace(/"/g, "&quot;")}">${labelAman}</a>`);
      }
      perbaruiKonten(htmlKeMdAman(visualRef.current.innerHTML));
      setEror(null);
      setInfo("Tautan ditambahkan.");
      return;
    }
    const ta = kontenRef.current;
    const rentang = rentangKursorRef.current;
    const mulai = rentang?.awal ?? ta?.selectionStart ?? konten.length;
    const akhir = rentang?.akhir ?? ta?.selectionEnd ?? mulai;
    const nilai = kontenNilaiRef.current;
    const terpilih = nilai.slice(mulai, akhir);
    const masukanUrl = window.prompt("Tempel URL tautan:", "https://");
    if (!masukanUrl) return;
    const url = masukanUrl.trim();
    if (!/^(https?:\/\/|\/)/i.test(url) || /^(javascript|data|vbscript):/i.test(url)) {
      setEror("URL tautan harus berupa http(s) atau path internal yang aman.");
      return;
    }
    const label = terpilih || window.prompt("Teks tautan:", "Baca selengkapnya")?.trim();
    if (!label) return;
    const kontenSaatIni = kontenNilaiRef.current;
    const awal = kontenSaatIni.slice(0, mulai);
    const akhirKonten = kontenSaatIni.slice(akhir);
    const sisipan = `[${label}](${url})`;
    perbaruiKonten(`${awal}${sisipan}${akhirKonten}`);
    setPratinjau(false);
    setEror(null);
    setInfo("Tautan ditambahkan.");
    requestAnimationFrame(() => {
      ta?.focus({ preventScroll: true });
      ta?.setSelectionRange(mulai + sisipan.length, mulai + sisipan.length);
    });
  }

  function toggleTag(id: string) {
    setTagIds((ts) => (ts.includes(id) ? ts.filter((t) => t !== id) : [...ts, id]));
  }

  async function simpan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMemuat(true);
    setStatusSimpan("menyimpan");
    setEror(null);
    setInfo(null);

    const payload = {
      judul,
      ringkasan,
      konten,
      gambarUtama: gambarUtama || null,
      kategoriId,
      tagIds,
      visibilitasPenulis: visibilitas,
      namaTampilanKustom: visibilitas === "SAMARAN" ? namaSamaran : null,
      ...(buat ? { ajukan } : {}),
    };

    try {
      const url = artikelId ? `/api/artikel/${artikelId}` : "/api/artikel";
      const res = await fetch(url, {
        method: artikelId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      let data: { ok?: boolean; error?: string; status?: string; id?: string } = {};
      try {
        data = (await res.json()) as { ok?: boolean; error?: string; status?: string; id?: string };
      } catch {
        const teksMentah = (await res.text().catch(() => "")) || "";
        data = {
          error: teksMentah.startsWith("{")
            ? "Respons server tidak valid."
            : `Server tidak membalas JSON (kode ${res.status}). Silakan coba lagi.`
        };
      }
      if (!res.ok || !data.ok) {
        setEror(data.error ?? "Gagal menyimpan artikel.");
        setStatusSimpan("gagal");
        setMemuat(false);
        return;
      }
      if (data.id && !artikelId) setArtikelId(data.id);
      if (buat) {
        try { window.localStorage.removeItem(kunciDraf); } catch { /* abaikan */ }
        router.push("/dasbor/tulisan-saya");
        router.refresh();
        return;
      }
      setInfo(
        ajukan
          ? "Artikel dikirim ulang ke redaksi."
          : `Tersimpan (status: ${data.status ?? "draft"}).`,
      );
      setAjukan(false);
      setStatusSimpan("tersimpan");
      setMemuat(false);
      router.refresh();
    } catch {
      setEror("Tidak dapat menghubungi server.");
      setStatusSimpan("gagal");
      setMemuat(false);
    }
  }

  return (
    <form onSubmit={simpan} className={`${fokus ? "editor-fokus" : ""} pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-6`}>
      <details className="editor-chrome mb-4 border-l-4 border-gmnimerah-500 bg-kertas-100 px-3 py-2 text-xs leading-relaxed text-hitam-700">
        <summary className="cursor-pointer font-bold text-hitam-900">Tips menulis dan menyimpan</summary>
        <ol className="mt-2 list-inside list-decimal space-y-1">
          <li>Isi tulisan minimal 40 karakter; ringkasan dan cover bersifat opsional.</li>
          <li>Pilih teks untuk memformat, atau gunakan Ctrl/Cmd+B dan Ctrl/Cmd+I.</li>
          <li>Pratinjau memeriksa tampilan; draf tersimpan otomatis di perangkat dan akun.</li>
          <li>Simpan &amp; Ajukan mengirim tulisan ke redaksi untuk ditinjau.</li>
        </ol>
      </details>
      {/* Aksi halaman dipisahkan dari toolbar agar tidak bertumpuk di mobile. */}
      <div className="z-30 -mx-3 mb-3 border-b border-hitam-200 bg-kertas-50/90 px-3 py-2 sm:sticky sm:top-0 sm:backdrop-blur-md sm:-mx-4 sm:mb-4 sm:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="shrink-0 font-serif text-sm font-bold text-hitam-900">
            {buat ? "Tulisan Baru" : "Edit Tulisan"}
          </span>
          <div className="flex w-full gap-2 sm:ml-auto sm:w-auto">
            <button type="button" onClick={() => setFokus((nilai) => !nilai)} className="min-h-11 flex-1 border border-hitam-200 bg-white px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider text-hitam-700 transition-colors hover:border-hitam-900 hover:text-hitam-900 sm:flex-none">{fokus ? "Keluar Fokus" : "Mode Fokus"}</button>
            <button
              type="button"
              onClick={() => setPanel(true)}
              className="min-h-11 flex-1 border border-hitam-200 bg-white px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider text-hitam-700 transition-colors hover:border-hitam-900 hover:text-hitam-900 sm:flex-none"
            >
              Kategori &amp; Tag
            </button>
            <button
              type="button"
              aria-pressed={modeVisual}
              onClick={() => setModeVisual((p) => !p)}
              className={`min-h-11 flex-1 border px-3 py-2 font-sans text-xs font-semibold transition-colors sm:flex-none ${modeVisual ? "border-hitam-900 bg-hitam-900 text-white" : "border-hitam-200 bg-white text-hitam-700 hover:border-hitam-900"}`}
            >
              {modeVisual ? "Mode sumber" : "Mode visual"}
            </button>
            <button
              type="button"
              onClick={() => setPratinjau((p) => !p)}
              className="min-h-11 flex-1 border border-hitam-900 px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider text-hitam-900 transition-colors hover:bg-hitam-900 hover:text-white sm:flex-none"
            >
              {pratinjau ? "Tulis" : "Pratinjau"}
            </button>
            {!pratinjau && (
              <button
                type="button"
                aria-pressed={pratinjauLangsung}
                onClick={() => setPratinjauLangsung((p) => !p)}
                className={`min-h-11 flex-1 border px-3 py-2 font-sans text-xs font-semibold transition-colors sm:flex-none ${pratinjauLangsung ? "border-gmnimerah-500 bg-gmnimerah-50 text-gmnimerah-700" : "border-hitam-200 bg-white text-hitam-700 hover:border-hitam-900"}`}
              >
                {pratinjauLangsung ? "Tutup hasil" : "Hasil langsung"}
              </button>
            )}
          </div>
        </div>
      </div>

      {eror && (
        <p role="alert" className="mb-6 border-2 border-gmnimerah-500 bg-gmnimerah-50 px-3 py-2 text-sm font-semibold text-gmnimerah-700">
          {eror}
        </p>
      )}
      {info && (
        <p role="status" className="mb-6 border-2 border-hitam-900 bg-kertas-200 px-3 py-2 text-sm font-semibold text-hitam-800">
          {info}
        </p>
      )}

      <div className="mx-auto w-full max-w-2xl">
        <label className="block">
          <span className="sr-only">Judul</span>
          <input
            type="text"
            required
            minLength={8}
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
            className="w-full border-0 bg-transparent px-0 font-serif text-3xl font-extrabold leading-tight text-hitam-900 outline-none placeholder:text-hitam-300 md:text-4xl lg:text-5xl"
            placeholder="Judul tulisan…"
          />
        </label>

        <label className="mt-4 block">
          <span className="sr-only">Ringkasan</span>
          <textarea
            ref={ringkasanRef}
            rows={2}
            value={ringkasan}
            onChange={(e) => setRingkasan(e.target.value)}
            className="w-full resize-none border-0 border-l-2 border-hitam-200 bg-transparent px-0 py-0 pl-3 font-serif text-lg italic leading-relaxed text-hitam-600 outline-none placeholder:text-hitam-300"
            maxLength={300}
            placeholder="Ringkasan singkat (opsional) — satu-dua kalimat pemikat pembaca."
          />
        </label>

      {!pratinjau && (
        <div className="relative mt-6 sm:mt-8">
          <div
            role="toolbar"
            aria-label="Pemformatan tulisan"
            className="sticky top-0 z-20 -mx-3 mb-3 border-y border-hitam-200 bg-kertas-50/95 px-2 py-1.5 shadow-[0_3px_12px_rgba(0,0,0,0.06)] backdrop-blur-md sm:static sm:mx-0 sm:border-y-0 sm:px-0 sm:py-0 sm:shadow-none"
          >
            <div className="flex items-center gap-1">
              <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto pb-0.5">
              {FORMAT_MD.filter((format) => !format.pemisah).map((format) => (
                <button
                  key={format.label}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => formatMarkdown(format)}
                  className="min-h-11 shrink-0 rounded-full border border-hitam-200 bg-white px-3 py-2 font-sans text-xs font-semibold text-hitam-800 transition-colors duration-150 hover:border-hitam-900 hover:bg-hitam-900 hover:text-white active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none"
                  aria-label={`Sisipkan ${format.label}`}
                >
                  {format.label}
                </button>
              ))}
              </div>
              <details className="relative shrink-0">
                <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-full border border-hitam-200 px-3 py-2 font-mono text-xs font-bold text-gmnimerah-700 hover:bg-white">
                  Lainnya
                </summary>
                <div className="absolute right-0 top-full z-30 mt-2 grid min-w-44 gap-1 border border-hitam-200 bg-kertas-50 p-2 shadow-lg">
                  {FORMAT_MD.filter((format) => format.pemisah).map((format) => (
                    <button
                      key={format.label}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={(e) => {
                        e.currentTarget.closest("details")?.removeAttribute("open");
                        formatMarkdown(format);
                      }}
                      className="min-h-11 px-3 text-left font-mono text-xs text-hitam-700 hover:bg-kertas-200"
                    >
                      {format.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={unggahGambar}
                    onMouseDown={(e) => e.preventDefault()}
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                      e.currentTarget.closest("details")?.removeAttribute("open");
                      ambilRentangKursor();
                      unggahGambarRef.current?.click();
                    }}
                    className="min-h-11 px-3 text-left font-mono text-xs font-bold text-gmnimerah-700 hover:bg-kertas-200 disabled:opacity-50"
                  >
                    {unggahGambar ? "Mengunggah gambar…" : "Sisipkan gambar"}
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                      e.currentTarget.closest("details")?.removeAttribute("open");
                      sisipTautan();
                    }}
                    className="min-h-11 px-3 text-left font-mono text-xs font-bold text-gmnimerah-700 hover:bg-kertas-200"
                  >
                    Sisipkan tautan
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                      e.currentTarget.closest("details")?.removeAttribute("open");
                      sisipVideo();
                    }}
                    className="min-h-11 px-3 text-left font-mono text-xs font-bold text-gmnimerah-700 hover:bg-kertas-200"
                  >
                    Sisipkan video
                  </button>
                </div>
              </details>
            </div>
          </div>
          <span className="sr-only">Isi Tulisan</span>
          {modeVisual ? (
            <div
              ref={visualRef}
              contentEditable
              suppressContentEditableWarning
              role="textbox"
              aria-label="Isi tulisan visual"
              onInput={(e) => perbaruiKonten(htmlKeMdAman(e.currentTarget.innerHTML))}
              onKeyDown={tanganiShortcut}
              onSelect={() => {
                const seleksi = window.getSelection();
                if (seleksi?.rangeCount) rentangVisualRef.current = seleksi.getRangeAt(0).cloneRange();
              }}
              onKeyUp={() => {
                const seleksi = window.getSelection();
                if (seleksi?.rangeCount) rentangVisualRef.current = seleksi.getRangeAt(0).cloneRange();
              }}
              onPointerUp={() => {
                const seleksi = window.getSelection();
                if (seleksi?.rangeCount) rentangVisualRef.current = seleksi.getRangeAt(0).cloneRange();
              }}
              className="konten-artikel editor-visual min-h-[15rem] h-[min(62dvh,36rem)] max-h-[70dvh] overflow-y-auto overscroll-contain rounded-md border border-hitam-200 bg-white px-4 py-4 text-base leading-[1.8] text-hitam-800 shadow-sm outline-none transition-[border-color,box-shadow] duration-150 focus:border-gmnimerah-500 focus:shadow-[0_0_0_3px_rgba(180,35,24,0.08)] sm:text-lg md:text-xl motion-reduce:transition-none"
            />
          ) : (
          <div className="rounded-md border border-hitam-200 bg-white shadow-sm transition-[border-color,box-shadow] duration-150 focus-within:border-gmnimerah-500 focus-within:shadow-[0_0_0_3px_rgba(180,35,24,0.08)] motion-reduce:transition-none">
          <textarea
            required
            minLength={40}
            rows={18}
            ref={kontenRef}
            value={konten}
            onChange={(e) => {
              rentangKursorRef.current = {
                awal: e.target.selectionStart,
                akhir: e.target.selectionEnd,
              };
              perbaruiKonten(e.target.value);
            }}
            onSelect={(e) => {
              rentangKursorRef.current = {
                awal: e.currentTarget.selectionStart,
                akhir: e.currentTarget.selectionEnd,
              };
            }}
            onKeyUp={(e) => {
              rentangKursorRef.current = {
                awal: e.currentTarget.selectionStart,
                akhir: e.currentTarget.selectionEnd,
              };
            }}
            onPointerUp={(e) => {
              rentangKursorRef.current = {
                awal: e.currentTarget.selectionStart,
                akhir: e.currentTarget.selectionEnd,
              };
            }}
            onKeyDown={tanganiShortcut}
            onPaste={tanganiPaste}
            onDragOver={(e) => {
              if (!e.dataTransfer.types.includes("Files")) return;
              e.preventDefault();
              setSeretGambar(true);
            }}
            onDragLeave={() => setSeretGambar(false)}
            onDrop={tanganiDrop}
            aria-label="Isi tulisan. Tempel atau seret gambar untuk mengunggah."
            className={`h-[min(62dvh,36rem)] min-h-[15rem] max-h-[70dvh] w-full resize-none overflow-y-auto overscroll-contain border-0 bg-transparent px-4 py-4 font-sans text-base leading-[1.8] text-hitam-800 outline-none placeholder:text-hitam-400 sm:text-lg md:resize-y md:text-xl ${seretGambar ? "rounded-sm bg-gmnimerah-50 ring-2 ring-inset ring-gmnimerah-500" : ""}`}
            placeholder="Mulai menulis…"
          />
          </div>
          )}
          {seretGambar && (
            <p className="pointer-events-none absolute inset-x-0 top-4 text-center font-mono text-xs font-bold uppercase tracking-widest text-gmnimerah-700">
              Lepaskan gambar untuk menyisipkan
            </p>
          )}
          {unggahGambar && (
            <p className="mt-2 font-mono text-xs text-hitam-500" role="status" aria-live="polite">
              Mengunggah gambar…
            </p>
          )}
          <p className="mt-2 px-1 text-xs leading-relaxed text-hitam-500">
            Pilih teks untuk format. Bisa juga gunakan Ctrl/Cmd+B (tebal), Ctrl/Cmd+I (miring), atau tempel gambar.
          </p>
          {pratinjauGambarHtml && (
            <section className="mt-4 rounded-md border border-hitam-200 bg-kertas-100 p-3" aria-label="Pratinjau gambar dalam tulisan">
              <p className="mb-2 text-xs font-semibold text-hitam-700">Pratinjau gambar dalam tulisan</p>
              <div
                className="konten-artikel editor-image-preview grid gap-3 sm:grid-cols-2"
                dangerouslySetInnerHTML={{ __html: pratinjauGambarHtml }}
              />
            </section>
          )}
        </div>
      )}

      {!pratinjau && pratinjauLangsung && (
        <section className="editor-preview-enter mt-6 border-t-2 border-hitam-900 pt-5" aria-label="Hasil tulisan langsung">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700">Hasil langsung</p>
              <p className="mt-1 text-xs text-hitam-500">Tampilan ini mengikuti hasil terbit, tanpa mengubah isi sumber.</p>
            </div>
            <span className="rounded-full bg-kertas-200 px-2 py-1 text-[10px] font-semibold text-hitam-600">Pratinjau</span>
          </div>
          <div className="konten-artikel rounded-md border border-hitam-200 bg-white px-4 py-2 shadow-sm sm:px-6" dangerouslySetInnerHTML={{ __html: pratinjauHtml }} />
        </section>
      )}

      <input
        ref={unggahGambarRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        multiple
        onChange={unggahGambarKonten}
        className="hidden"
        aria-hidden
        tabIndex={-1}
      />

      {!pratinjau && (
        <div className="editor-chrome mt-8 border-t border-hitam-200 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-hitam-700">
                Gambar sampul <span className="font-normal normal-case tracking-normal text-hitam-500">(opsional)</span>
              </p>
              <p className="mt-1 text-xs text-hitam-500">
                {gambarUtama ? "Sampul sudah ditambahkan." : "Tambahkan gambar yang mewakili tulisan."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => unggahCoverArtikelRef.current?.click()}
              disabled={unggahCoverArtikel}
              className="min-h-11 border border-hitam-300 bg-white px-4 py-2 font-mono text-xs font-bold text-gmnimerah-700 transition-colors hover:border-gmnimerah-500 disabled:opacity-50"
              aria-label={gambarUtama ? "Ganti gambar sampul" : "Unggah gambar sampul"}
            >
              {unggahCoverArtikel ? "Mengunggah…" : gambarUtama ? "Ganti sampul" : "Tambah sampul"}
            </button>
            <input
              ref={unggahCoverArtikelRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleUnggahCoverArtikel}
              className="hidden"
              aria-hidden
              tabIndex={-1}
            />
          </div>
        </div>
      )}

      {!pratinjau && (
        <details className="editor-chrome mt-4 border border-hitam-200 bg-kertas-100 px-3 py-2">
          <summary className="min-h-11 cursor-pointer py-3 font-mono text-xs font-bold uppercase tracking-widest text-hitam-700">
            SEO &amp; keterbacaan
          </summary>
          <div className="mt-2 grid gap-3 md:grid-cols-2">
            <div className="border border-hitam-200 bg-white p-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-400">Pratinjau hasil pencarian</p>
              <p className="mt-2 truncate text-base font-semibold text-blue-800">{judul || "Judul artikel"}</p>
              <p className="truncate text-xs text-green-700">infomarhaen.id/artikel/{slugPreview}</p>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-hitam-500">{ringkasan || "Ringkasan artikel akan tampil di sini sebagai cuplikan pencarian."}</p>
            </div>
            <div className="border border-hitam-200 bg-white p-3 text-sm text-hitam-700">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-400">Keterbacaan ringan</p>
              <p className="mt-2"><strong>{statistik.kata}</strong> kata · rata-rata <strong>{statistik.rataKata ? statistik.rataKata.toFixed(1) : "0"}</strong> kata/kalimat</p>
              <p className="mt-1 text-xs text-hitam-500">{statistik.label}. Pecah kalimat panjang agar suara tulisan tetap lugas dan mudah diikuti.</p>
            </div>
          </div>
        </details>
      )}

      {pratinjau && (
        <div className="editor-preview-enter mt-8">
          <h2 className="font-serif text-3xl font-extrabold leading-tight text-hitam-900 md:text-4xl">
            {judul || "(tanpa judul)"}
          </h2>
          {ringkasan.trim() && (
            <p className="mt-3 border-l-4 border-gmnimerah-500 pl-3 font-serif text-base italic text-hitam-600">
              {ringkasan}
            </p>
          )}
          <div
            className="konten-artikel mt-8"
            dangerouslySetInnerHTML={{ __html: pratinjauHtml }}
          />
        </div>
      )}

      </div>

      {/* Drawer pengaturan — Kategori, Tag, Visibilitas (gaya Medium) */}
      <PanelPengaturan buka={panel} onTutup={() => setPanel(false)} judul="Kategori & Tag">
        <label className="block">
          <span className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-600">
            Kategori
          </span>
          <select
            value={kategoriId}
            onChange={(e) => setKategoriId(e.target.value)}
            className="w-full border-2 border-hitam-900 bg-white px-3 py-2 font-sans text-sm text-hitam-900 outline-none focus:border-gmnimerah-500"
          >
            {kategori.map((k) => (
              <option key={k.id} value={k.id}>
                {k.isTetap ? `${k.nama} (tetap)` : k.nama}
              </option>
            ))}
          </select>
        </label>

        <div>
          <span className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-600">
            Tag (maks. 5)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => toggleTag(t.id)}
                className={`border px-2 py-1 font-mono text-[11px] uppercase tracking-wide transition-colors ${
                  tagIds.includes(t.id)
                    ? "border-gmnimerah-500 bg-gmnimerah-500 text-white"
                    : "border-hitam-300 bg-kertas-100 text-hitam-600 hover:border-hitam-900"
                }`}
              >
                {t.nama}
              </button>
            ))}
          </div>
        </div>

        <fieldset>
          <legend className="mb-1 font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-600">
            Visibilitas Penulis
          </legend>
          <div className="grid gap-3">
            {PILIHAN_VISIBILITAS.map((p) => (
              <label
                key={p.nilai}
                className={`flex cursor-pointer items-start gap-3 border-2 p-3 transition-colors ${
                  visibilitas === p.nilai
                    ? "border-gmnimerah-500 bg-gmnimerah-50"
                    : "border-hitam-200 bg-white hover:border-hitam-900"
                }`}
              >
                <input
                  type="radio"
                  name="visibilitas"
                  value={p.nilai}
                  checked={visibilitas === p.nilai}
                  onChange={() => setVisibilitas(p.nilai)}
                  className="mt-1 accent-gmnimerah-500"
                />
                <span>
                  <span className="block font-sans text-sm font-bold text-hitam-900">
                    {p.label}
                  </span>
                  <span className="block text-xs text-hitam-500">{p.bantu}</span>
                </span>
              </label>
            ))}
          </div>
          {visibilitas === "SAMARAN" && (
            <label className="mt-3 block">
              <span className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-600">
                Nama Samaran
              </span>
              <input
                type="text"
                required
                value={namaSamaran}
                onChange={(e) => setNamaSamaran(e.target.value)}
                className="w-full border-2 border-hitam-900 bg-white px-3 py-2 font-sans text-sm text-hitam-900 outline-none focus:border-gmnimerah-500"
                placeholder="mis. Kader Cakrabirawa (tidak tertaut ke profil)"
              />
            </label>
          )}
        </fieldset>
      </PanelPengaturan>

      {/* Bilah aksi bawah — lengket + blur, penanda gaya editor fokus konten */}
      <div className="sticky bottom-0 z-30 -mx-3 mt-10 border-t border-hitam-200 bg-kertas-50/90 px-3 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md sm:-mx-4 sm:px-4 sm:pb-3">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-3">
          {buat ? (
            <>
              <button
                type="submit"
                disabled={memuat}
                className="min-h-11 flex-1 bg-gmnimerah-500 px-3 py-2 font-sans text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-gmnimerah-600 disabled:opacity-50 sm:flex-none sm:px-5 sm:text-[13px]"
              >
                {memuat ? "Menyimpan…" : "Simpan Draf"}
              </button>
              <button
                type="submit"
                disabled={memuat}
                onClick={() => setAjukan(true)}
                className="min-h-11 flex-1 border-2 border-hitam-900 px-3 py-2 font-sans text-xs font-bold uppercase tracking-wide text-hitam-900 transition-colors hover:bg-hitam-900 hover:text-white disabled:opacity-50 sm:flex-none sm:px-5 sm:text-[13px]"
              >
                {memuat ? "Mengajukan…" : "Simpan & Ajukan"}
              </button>
            </>
          ) : (
            <>
              <button
                type="submit"
                disabled={memuat}
                className="min-h-11 flex-1 bg-gmnimerah-500 px-3 py-2 font-sans text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-gmnimerah-600 disabled:opacity-50 sm:flex-none sm:px-5 sm:text-[13px]"
              >
                {memuat ? "Menyimpan…" : "Simpan Perubahan"}
              </button>
              <button
                type="submit"
                disabled={memuat}
                onClick={() => setAjukan(true)}
                className="min-h-11 flex-1 border-2 border-hitam-900 px-3 py-2 font-sans text-xs font-bold uppercase tracking-wide text-hitam-900 transition-colors hover:bg-hitam-900 hover:text-white disabled:opacity-50 sm:flex-none sm:px-5 sm:text-[13px]"
              >
                {memuat ? "Mengajukan…" : "Simpan & Ajukan Ulang"}
              </button>
            </>
          )}
          <div className="flex w-full items-center justify-between gap-3 sm:w-auto">
            <span className="font-mono text-xs text-hitam-600" role="status" aria-live="polite">
              {labelStatusSimpan}
            </span>
            <span className="shrink-0 font-mono text-xs text-hitam-500">
              {konten.trim() ? `${konten.trim().split(/\s+/).length} kata` : "0 kata"}
            </span>
          </div>
        </div>
      </div>
    </form>
  );
}
