"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { htmlKeMd, mdKeHtml } from "@/lib/markdown";
import { idYoutube, sisipAtKursor } from "@/lib/editor-util";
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

type StatusSimpan = "siap" | "menyimpan" | "tersimpan" | "gagal";
type DataDraf = {
  judul: string;
  ringkasan: string;
  konten: string;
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

/** Tombol sisip Markdown pada toolbar editor (gaya Medium). */
const SNIPPET_MD: Array<{ teks: string; label: string }> = [
  { teks: "## ", label: "H2" },
  { teks: "- ", label: "List" },
  { teks: "**teks**", label: "Bold" },
  { teks: "_teks_", label: "Miring" },
  { teks: "> ", label: "Kutipan" },
  { teks: "\n\n---\n\n", label: "Pemisah" },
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
  const [memuat, setMemuat] = useState(false);
  const [eror, setEror] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(() => (drafAwal ? "Draf lokal dipulihkan dari perangkat ini." : null));
  const [unggahGambar, setUnggahGambar] = useState(false);
  const [unggahCoverArtikel, setUnggahCoverArtikel] = useState(false);
  const [gambarUtama, setGambarUtama] = useState(artikel?.gambarUtama ?? "");
  const [panel, setPanel] = useState(false);
  const [fokus, setFokus] = useState(false);
  const [statusSimpan, setStatusSimpan] = useState<StatusSimpan>("siap");
  const [artikelId, setArtikelId] = useState(artikel?.id ?? "");
  const autosaveSiap = useRef(false);
  const kontenRef = useRef<HTMLTextAreaElement>(null);
  const ringkasanRef = useRef<HTMLTextAreaElement>(null);
  const unggahGambarRef = useRef<HTMLInputElement>(null);
  const unggahCoverArtikelRef = useRef<HTMLInputElement>(null);

  const pratinjauHtml = useMemo(() => mdKeHtmlAman(konten), [konten]);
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

  useEffect(() => {
    autosaveSiap.current = true;
  }, []);

  const dataDraf = useMemo<DataDraf>(() => ({
    judul,
    ringkasan,
    konten,
    kategoriId,
    tagIds,
    visibilitas,
    namaSamaran,
  }), [judul, ringkasan, konten, kategoriId, tagIds, visibilitas, namaSamaran]);

  useEffect(() => {
    if (!autosaveSiap.current) return;
    setStatusSimpan("menyimpan");
    const timer = window.setTimeout(() => {
      try { window.localStorage.setItem(kunciDraf, JSON.stringify({ ...dataDraf, disimpanAt: new Date().toISOString() })); setStatusSimpan("tersimpan"); }
      catch { setStatusSimpan("gagal"); }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [dataDraf, kunciDraf]);

  useEffect(() => {
    if (!autosaveSiap.current || !kategoriId) return;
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
    const textarea = kontenRef.current;
    if (!textarea || pratinjau) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.max(textarea.scrollHeight, 360)}px`;
  }, [konten, pratinjau]);

  useEffect(() => {
    const textarea = ringkasanRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [ringkasan]);

  function sisip(teks: string) {
    setKonten((k) => (k.length === 0 ? teks : `${k}\n\n${teks}`));
    setPratinjau(false);
  }

  /** Sisip teks Markdown tepat pada kursor textarea isi artikel. */
  function sisipKursor(teks: string) {
    const ta = kontenRef.current;
    if (!ta) {
      sisip(teks);
      return;
    }
    const hasil = sisipAtKursor(ta, konten, teks);
    setKonten(hasil.nilai);
    setPratinjau(false);
    requestAnimationFrame(() => {
      ta.focus();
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
  async function unggahGambarKonten(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUnggahGambar(true);
    setEror(null);
    setInfo(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("jenis", "artikel");
      const res = await fetch("/api/media", { method: "POST", body: fd });
      const data = (await res.json()) as { ok?: boolean; url?: string; error?: string };
      if (!res.ok || !data.ok || !data.url) {
        setEror(data.error ?? "Upload gagal. Coba gambar lain (maks 2 MB).");
        return;
      }
      sisipKursor(`\n![${file.name.replace(/\.[a-z0-9]+$/i, "")}](${data.url})\n`);
      setInfo("Gambar tersisip ke isi artikel (lihat Pratinjau).");
    } catch {
      setEror("Tidak dapat menghubungi server untuk upload.");
    } finally {
      setUnggahGambar(false);
    }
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
    const ta = kontenRef.current;
    const mulai = ta?.selectionStart ?? konten.length;
    const akhir = ta?.selectionEnd ?? mulai;
    const terpilih = konten.slice(mulai, akhir);
    const masukanUrl = window.prompt("Tempel URL tautan:", "https://");
    if (!masukanUrl) return;
    const url = masukanUrl.trim();
    if (!/^(https?:\/\/|\/)/i.test(url) || /^(javascript|data|vbscript):/i.test(url)) {
      setEror("URL tautan harus berupa http(s) atau path internal yang aman.");
      return;
    }
    const label = terpilih || window.prompt("Teks tautan:", "Baca selengkapnya")?.trim();
    if (!label) return;
    const awal = konten.slice(0, mulai);
    const akhirKonten = konten.slice(akhir);
    const sisipan = `[${label}](${url})`;
    setKonten(`${awal}${sisipan}${akhirKonten}`);
    setPratinjau(false);
    setEror(null);
    setInfo("Tautan ditambahkan.");
    requestAnimationFrame(() => {
      ta?.focus();
      ta?.setSelectionRange(mulai + sisipan.length, mulai + sisipan.length);
    });
  }

  function toggleTag(id: string) {
    setTagIds((ts) => (ts.includes(id) ? ts.filter((t) => t !== id) : [...ts, id]));
  }

  async function simpan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMemuat(true);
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
        method: buat ? "POST" : "PATCH",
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
      setMemuat(false);
    }
  }

  return (
    <form onSubmit={simpan} className={`${fokus ? "editor-fokus" : ""} pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-6`}>
      <div className="editor-chrome mb-4 border-l-4 border-gmnimerah-500 bg-kertas-100 px-3 py-2 text-xs leading-relaxed text-hitam-700">
        <p className="font-bold text-hitam-900">Cara menulis dan mengirim artikel:</p>
        <ol className="mt-1 list-inside list-decimal space-y-0.5">
          <li>Isi judul, ringkasan, kategori, dan isi tulisan minimal 40 karakter.</li>
          <li>Gunakan toolbar untuk format; tombol unggah gambar akan menyisipkan gambar ke posisi kursor.</li>
          <li>Pilih Pratinjau untuk memeriksa tampilan sebelum menyimpan.</li>
          <li>Simpan Draf untuk melanjutkan nanti, atau Simpan &amp; Ajukan agar redaksi meninjau tulisan.</li>
        </ol>
      </div>
      {/* Aksi halaman dipisahkan dari toolbar agar tidak bertumpuk di mobile. */}
      <div className="sticky top-0 z-30 -mx-3 mb-3 border-b border-hitam-200 bg-kertas-50/90 px-3 py-2 backdrop-blur-md sm:-mx-4 sm:mb-4 sm:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="shrink-0 font-serif text-sm font-bold text-hitam-900">
            {buat ? "Tulisan Baru" : "Edit Tulisan"}
          </span>
          <div className="flex w-full gap-2 sm:ml-auto sm:w-auto">
            <button type="button" onClick={() => setFokus((nilai) => !nilai)} className="min-h-10 flex-1 border border-hitam-200 bg-white px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-hitam-700 transition-colors hover:border-hitam-900 hover:text-hitam-900 sm:flex-none">{fokus ? "Keluar Fokus" : "Mode Fokus"}</button>
            <button
              type="button"
              onClick={() => setPanel(true)}
              className="min-h-10 flex-1 border border-hitam-200 bg-white px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-hitam-700 transition-colors hover:border-hitam-900 hover:text-hitam-900 sm:flex-none"
            >
              Kategori &amp; Tag
            </button>
            <button
              type="button"
              onClick={() => setPratinjau((p) => !p)}
              className="min-h-10 flex-1 border border-hitam-900 px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-hitam-900 transition-colors hover:bg-hitam-900 hover:text-white sm:flex-none"
            >
              {pratinjau ? "Tulis" : "Pratinjau"}
            </button>
          </div>
        </div>
      </div>

      {/* Toolbar format melayang di atas bilah simpan saat menulis di mobile. */}
      {!pratinjau && (
        <div
          role="toolbar"
          aria-label="Pemformatan tulisan"
          className="sticky bottom-16 z-20 -mx-3 mb-6 border-y border-hitam-200 bg-kertas-50/95 px-3 py-1.5 pb-[env(safe-area-inset-bottom)] shadow-[0_-3px_12px_rgba(0,0,0,0.08)] backdrop-blur-md sm:static sm:mx-0 sm:border-y-0 sm:px-0 sm:py-0 sm:shadow-none"
        >
          <div className="flex min-w-0 items-center gap-1 overflow-x-auto pb-0.5">
            {SNIPPET_MD.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => sisipKursor(s.teks)}
                className="min-h-10 shrink-0 rounded-full border border-transparent px-3 py-2 font-mono text-[11px] text-hitam-600 transition-colors hover:border-hitam-200 hover:bg-white hover:text-hitam-900"
                aria-label={`Sisipkan ${s.label}`}
              >
                {s.label}
              </button>
            ))}
            <button
              type="button"
              disabled={unggahGambar}
              onClick={() => unggahGambarRef.current?.click()}
              className="min-h-10 shrink-0 rounded-full border border-transparent px-3 py-2 font-mono text-[11px] font-bold text-gmnimerah-700 transition-colors hover:border-gmnimerah-200 hover:bg-white disabled:opacity-50"
              aria-label="Sisipkan gambar"
            >
              {unggahGambar ? "Mengunggah…" : "Gambar"}
            </button>
            <button
              type="button"
              onClick={sisipTautan}
              className="min-h-10 shrink-0 rounded-full border border-transparent px-3 py-2 font-mono text-[11px] font-bold text-gmnimerah-700 transition-colors hover:border-gmnimerah-200 hover:bg-white"
              aria-label="Sisipkan tautan"
            >
              Link
            </button>
            <button
              type="button"
              onClick={sisipVideo}
              className="min-h-10 shrink-0 rounded-full border border-transparent px-3 py-2 font-mono text-[11px] font-bold text-gmnimerah-700 transition-colors hover:border-gmnimerah-200 hover:bg-white"
              aria-label="Sisipkan video YouTube"
            >
              Video
            </button>
          </div>
        </div>
      )}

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

      <div className="mx-auto w-full max-w-3xl">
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

        {gambarUtama && (
          <div className="mt-4 block">
            <span className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-600">
              Gambar Cover
            </span>
            <button
              type="button"
              onClick={() => unggahCoverArtikelRef.current?.click()}
              disabled={unggahCoverArtikel}
              className="min-h-10 shrink-0 rounded-full border border-transparent px-3 py-2 font-mono text-[11px] font-bold text-gmnimerah-700 transition-colors hover:border-gmnimerah-200 hover:bg-white disabled:opacity-50"
              aria-label="Ganti gambar cover"
            >
              {unggahCoverArtikel ? "Mengunggah…" : "Ganti Cover"}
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
        )}
        {!gambarUtama && (
          <div className="mt-4 block">
            <span className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-600">
              Gambar Cover (opsional)
            </span>
            <button
              type="button"
              onClick={() => unggahCoverArtikelRef.current?.click()}
              disabled={unggahCoverArtikel}
              className="min-h-10 shrink-0 rounded-full border border-transparent px-3 py-2 font-mono text-[11px] font-bold text-gmnimerah-700 transition-colors hover:border-gmnimerah-200 hover:bg-white disabled:opacity-50"
              aria-label="Unggah gambar cover"
            >
              {unggahCoverArtikel ? "Mengunggah…" : "Unggah Cover"}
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
        )}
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

        <details className="editor-chrome mt-6 border border-hitam-200 bg-kertas-100 px-3 py-2">
          <summary className="cursor-pointer font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-700">SEO &amp; keterbacaan</summary>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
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

      {!pratinjau && (
        <div className="mt-8">
          <span className="sr-only">Isi Tulisan (Markdown)</span>
          <textarea
            required
            minLength={40}
            rows={18}
            ref={kontenRef}
            value={konten}
            onChange={(e) => setKonten(e.target.value)}
            className="min-h-[360px] w-full resize-none overflow-hidden border-0 bg-transparent px-0 py-0 font-sans text-lg leading-[1.85] text-hitam-800 outline-none placeholder:text-hitam-300 md:text-xl"
            placeholder="Mulai menulis…"
          />
        </div>
      )}

      <input
        ref={unggahGambarRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={unggahGambarKonten}
        className="hidden"
        aria-hidden
        tabIndex={-1}
      />

      {pratinjau && (
        <div className="mt-8">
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
                className="bg-gmnimerah-500 px-5 py-2.5 font-sans text-[13px] font-bold uppercase tracking-wide text-white transition-colors hover:bg-gmnimerah-600 disabled:opacity-50"
              >
                {memuat ? "Menyimpan…" : "Simpan Draf"}
              </button>
              <button
                type="submit"
                disabled={memuat}
                onClick={() => setAjukan(true)}
                className="border-2 border-hitam-900 px-5 py-2.5 font-sans text-[13px] font-bold uppercase tracking-wide text-hitam-900 transition-colors hover:bg-hitam-900 hover:text-white disabled:opacity-50"
              >
                {memuat ? "Mengajukan…" : "Simpan & Ajukan"}
              </button>
            </>
          ) : (
            <>
              <button
                type="submit"
                disabled={memuat}
                className="bg-gmnimerah-500 px-5 py-2.5 font-sans text-[13px] font-bold uppercase tracking-wide text-white transition-colors hover:bg-gmnimerah-600 disabled:opacity-50"
              >
                {memuat ? "Menyimpan…" : "Simpan Perubahan"}
              </button>
              <button
                type="submit"
                disabled={memuat}
                onClick={() => setAjukan(true)}
                className="border-2 border-hitam-900 px-5 py-2.5 font-sans text-[13px] font-bold uppercase tracking-wide text-hitam-900 transition-colors hover:bg-hitam-900 hover:text-white disabled:opacity-50"
              >
                {memuat ? "Mengajukan…" : "Simpan & Ajukan Ulang"}
              </button>
            </>
          )}
          <span className="font-mono text-[10px] uppercase tracking-widest text-hitam-400" role="status" aria-live="polite">
            {statusSimpan === "menyimpan" && "Menyimpan..."}
            {statusSimpan === "tersimpan" && "Tersimpan"}
            {statusSimpan === "gagal" && "Gagal menyimpan"}
          </span>
          <span className="ml-auto font-mono text-[10px] uppercase tracking-widest text-hitam-400">
            {konten.trim() ? `${konten.trim().split(/\s+/).length} kata` : "0 kata"}
          </span>
        </div>
      </div>
    </form>
  );
}
