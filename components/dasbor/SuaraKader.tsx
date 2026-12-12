"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type SuaraKaderPost = {
  id: string; isi: string; gambarUrl: string | null; createdAt: string;
  reaksiSaya: boolean; _count: { reaksi: number; komentar: number };
  penulis: { username: string; namaLengkap: string; fotoProfil: string | null; daerahAsal: string | null };
};

export type SuaraKaderAktivitas =
  | {
      jenis: "artikel";
      id: string;
      createdAt: string;
      href: string;
      judul: string;
      ringkasan: string | null;
      kategori: string;
      penulis: string;
    }
  | {
      jenis: "prompt";
      id: string;
      createdAt: string;
      href: string;
      pertanyaan: string;
      namaRuang: string;
      tutupAt: string;
    }
  | {
      jenis: "acara";
      id: string;
      createdAt: string;
      href: string;
      judul: string;
      deskripsi: string;
      lokasi: string | null;
      mulaiAt: string;
      namaRuang: string;
      jumlahRsvp: number;
    };

type KomentarPost = {
  id: string;
  isi: string;
  createdAt: string;
  penulis: { username: string; namaLengkap: string; fotoProfil: string | null };
  balasan: KomentarPost[];
};

type JenisFilter = "semua" | "suara" | "artikel" | "diskusi" | "agenda";
const FILTER_FEED: { id: JenisFilter; label: string }[] = [
  { id: "semua", label: "Semua" },
  { id: "suara", label: "Suara kader" },
  { id: "artikel", label: "Artikel" },
  { id: "diskusi", label: "Diskusi" },
  { id: "agenda", label: "Agenda" },
];
const PEMANTIK_SUARA = [
  { label: "Cerita lapangan", isi: "Dari pengalaman di lapangan, hal yang paling terasa hari ini adalah..." },
  { label: "Bahas isu", isi: "Ada satu isu yang perlu lebih banyak kita bahas bersama: ..." },
  { label: "Ajak bergerak", isi: "Kawan-kawan, langkah kecil yang bisa kita mulai bersama adalah..." },
];

function waktu(value: string) {
  return new Intl.RelativeTimeFormat("id", { numeric: "auto" }).format(Math.round((new Date(value).getTime() - Date.now()) / 86400000), "day");
}

function tanggal(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function waktuAcara(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

export function SuaraKader({
  awal,
  aktivitas = [],
  mengikuti = false,
  gagalMemuat = false,
  batch = 1,
  tab = "terbaru",
  jenisAwal = "semua",
  adaLagi = false,
}: {
  awal: SuaraKaderPost[];
  aktivitas?: SuaraKaderAktivitas[];
  mengikuti?: boolean;
  gagalMemuat?: boolean;
  batch?: number;
  tab?: "terbaru" | "mengikuti";
  jenisAwal?: JenisFilter;
  adaLagi?: boolean;
}) {
  const router = useRouter();
  const [jenisFilter, setJenisFilter] = useState<JenisFilter>(jenisAwal);
  const [memuatLagi, setMemuatLagi] = useState(false);
  const [posts, setPosts] = useState(awal);
  const [isi, setIsi] = useState("");
  const [gambarUrl, setGambarUrl] = useState<string | null>(null);
  const [memuatGambar, setMemuatGambar] = useState(false);
  const [sukses, setSukses] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const inputGambarRef = useRef<HTMLInputElement>(null);
  const [memuat, setMemuat] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [komentar, setKomentar] = useState<Record<string, KomentarPost[]>>({});
  const [komentarTerbuka, setKomentarTerbuka] = useState<string | null>(null);
  const [isiKomentar, setIsiKomentar] = useState("");
  const [balasKe, setBalasKe] = useState<{ postinganId: string; komentarId: string; nama: string } | null>(null);
  const [memuatKomentar, setMemuatKomentar] = useState(false);
  const [laporanKomentar, setLaporanKomentar] = useState<{ id: string; pesan: string; error: boolean } | null>(null);
  const [memuatLaporanKomentar, setMemuatLaporanKomentar] = useState<string | null>(null);
  const [memuatReaksi, setMemuatReaksi] = useState<string | null>(null);
  const [memuatKomentarUntuk, setMemuatKomentarUntuk] = useState<string | null>(null);
  const [gangguanInteraksi, setGangguanInteraksi] = useState<string | null>(null);
  const [statusBagikan, setStatusBagikan] = useState<{ id: string; pesan: string } | null>(null);
  // Hydrate client interaction state when server-provided feed props change.
  /* eslint-disable react-hooks/set-state-in-effect -- synchronize server-provided feed props */
  useEffect(() => {
    setPosts(awal);
    setJenisFilter(jenisAwal);
    setMemuatLagi(false);
  }, [awal, batch, jenisAwal]);
  /* eslint-enable react-hooks/set-state-in-effect */
  useEffect(() => {
    const fokusKomposerDariTautan = () => {
      if (window.location.hash !== "#buat-suara") return;
      const timer = window.setTimeout(() => {
        document.getElementById("buat-suara")?.scrollIntoView({ behavior: "smooth", block: "start" });
        textareaRef.current?.focus({ preventScroll: true });
      }, 0);
      return timer;
    };

    let timer = fokusKomposerDariTautan();
    const saatHashBerubah = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = fokusKomposerDariTautan();
    };
    window.addEventListener("hashchange", saatHashBerubah);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener("hashchange", saatHashBerubah);
    };
  }, []);
  const feed = [
    ...posts.map((post) => ({ jenis: "suara" as const, id: post.id, createdAt: post.createdAt, post })),
    ...aktivitas.map((item) => ({ jenis: "aktivitas" as const, id: item.id, createdAt: item.createdAt, item })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const jumlahPerJenis = {
    semua: feed.length,
    suara: feed.filter((item) => item.jenis === "suara").length,
    artikel: feed.filter((item) => item.jenis === "aktivitas" && item.item.jenis === "artikel").length,
    diskusi: feed.filter((item) => item.jenis === "aktivitas" && item.item.jenis === "prompt").length,
    agenda: feed.filter((item) => item.jenis === "aktivitas" && item.item.jenis === "acara").length,
  };
  const feedTersaring = jenisFilter === "semua"
    ? feed
    : feed.filter((item) => item.jenis === "suara"
      ? jenisFilter === "suara"
      : jenisFilter === "artikel"
        ? item.item.jenis === "artikel"
        : jenisFilter === "diskusi"
          ? item.item.jenis === "prompt"
          : item.item.jenis === "acara");

  function muatAktivitasLagi() {
    const query = new URLSearchParams({ batch: String(batch + 1) });
    if (tab === "mengikuti") query.set("tab", "mengikuti");
    if (jenisFilter !== "semua") query.set("jenis", jenisFilter);
    setMemuatLagi(true);
    router.push(`/dasbor/feed?${query.toString()}`, { scroll: false });
  }

  async function kirim(event: React.FormEvent) {
    event.preventDefault();
    if (isi.trim().length < 3) return;
    setMemuat(true); setError(null); setSukses(false);
    try {
      const res = await fetch("/api/kader/postingan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isi, gambarUrl }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Postingan gagal diterbitkan.");
      setPosts((lama) => [data.post, ...lama]);
      setIsi("");
      setGambarUrl(null);
      if (inputGambarRef.current) inputGambarRef.current.value = "";
      setJenisFilter("suara");
      setSukses(true);
    } catch (e) { setError(e instanceof Error ? e.message : "Postingan gagal diterbitkan."); }
    finally { setMemuat(false); }
  }

  async function unggahGambar(file?: File) {
    if (!file) return;
    setError(null);
    setSukses(false);
    if (!file.type.startsWith("image/")) {
      setError("Pilih file gambar PNG, JPEG, WebP, atau GIF.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Ukuran gambar maksimal 2 MB.");
      return;
    }
    setMemuatGambar(true);
    try {
      const form = new FormData();
      form.append("jenis", "suara");
      form.append("file", file);
      const res = await fetch("/api/media", { method: "POST", body: form });
      const data = await res.json() as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error ?? "Gambar gagal diunggah.");
      setGambarUrl(data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gambar gagal diunggah. Coba lagi.");
      if (inputGambarRef.current) inputGambarRef.current.value = "";
    } finally {
      setMemuatGambar(false);
    }
  }

  async function reaksi(id: string) {
    if (memuatReaksi) return;
    setMemuatReaksi(id);
    setGangguanInteraksi(null);
    try {
      const res = await fetch(`/api/kader/postingan/${id}/reaksi`, { method: "POST" });
      const data = await res.json() as { aktif?: boolean; total?: number; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Apresiasi belum berhasil disimpan.");
      setPosts((lama) => lama.map((p) => p.id === id ? { ...p, reaksiSaya: Boolean(data.aktif), _count: { ...p._count, reaksi: data.total ?? p._count.reaksi } } : p));
    } catch (e) {
      setGangguanInteraksi(e instanceof Error ? e.message : "Apresiasi belum berhasil disimpan.");
    } finally {
      setMemuatReaksi(null);
    }
  }

  async function bukaKomentar(id: string) {
    if (komentarTerbuka === id) { setKomentarTerbuka(null); return; }
    setKomentarTerbuka(id);
    if (komentar[id]) return;
    setMemuatKomentarUntuk(id);
    setGangguanInteraksi(null);
    try {
      const res = await fetch(`/api/kader/postingan/${id}/komentar`);
      const data = await res.json() as { komentar?: KomentarPost[]; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Komentar belum dapat dimuat.");
      setKomentar((lama) => ({ ...lama, [id]: data.komentar ?? [] }));
    } catch (e) {
      setGangguanInteraksi(e instanceof Error ? e.message : "Komentar belum dapat dimuat.");
    } finally {
      setMemuatKomentarUntuk(null);
    }
  }

  async function kirimKomentar(id: string) {
    if (isiKomentar.trim().length < 3) return;
    setMemuatKomentar(true); setError(null);
    try {
      const parentId = balasKe?.postinganId === id ? balasKe.komentarId : undefined;
      const res = await fetch(`/api/kader/postingan/${id}/komentar`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isi: isiKomentar, parentId }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Komentar gagal dikirim.");
      setKomentar((lama) => ({
        ...lama,
        [id]: parentId
          ? (lama[id] ?? []).map((item) => item.id === parentId ? { ...item, balasan: [...item.balasan, data.komentar] } : item)
          : [...(lama[id] ?? []), data.komentar],
      }));
      setPosts((lama) => lama.map((p) => p.id === id ? { ...p, _count: { ...p._count, komentar: p._count.komentar + 1 } } : p));
      setIsiKomentar("");
      setBalasKe(null);
    } catch (e) { setError(e instanceof Error ? e.message : "Komentar gagal dikirim."); }
    finally { setMemuatKomentar(false); }
  }

  async function lapor(id: string) {
    try {
      const res = await fetch(`/api/kader/postingan/${id}/lapor`, { method: "POST" });
      const data = await res.json() as { error?: string };
      setError(res.ok ? "Laporan diterima dan akan ditinjau." : data.error ?? "Laporan gagal dikirim.");
    } catch {
      setError("Laporan belum terkirim. Periksa koneksi lalu coba lagi.");
    }
  }

  async function bagikan(id: string, isiPost: string) {
    const url = `${window.location.origin}/dasbor/feed#post-${id}`;
    const dataBagikan = { title: "Suara Kader · info Marhaen", text: isiPost.slice(0, 180), url };
    setStatusBagikan(null);
    try {
      if (navigator.share) {
        await navigator.share(dataBagikan);
      } else {
        await navigator.clipboard.writeText(url);
        setStatusBagikan({ id, pesan: "Tautan suara berhasil disalin." });
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setStatusBagikan({ id, pesan: "Tautan belum dapat dibagikan. Coba lagi." });
    }
  }

  async function laporKomentar(postinganId: string, komentarId: string) {
    setMemuatLaporanKomentar(komentarId);
    setLaporanKomentar(null);
    try {
      const res = await fetch(`/api/kader/postingan/${postinganId}/komentar/${komentarId}/lapor`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Laporan komentar gagal dikirim.");
      setLaporanKomentar({ id: postinganId, pesan: "Laporan diterima dan akan ditinjau.", error: false });
    } catch (e) {
      setLaporanKomentar({
        id: postinganId,
        pesan: e instanceof Error ? e.message : "Laporan komentar gagal dikirim.",
        error: true,
      });
    } finally {
      setMemuatLaporanKomentar(null);
    }
  }

  return <div className="feed-kader space-y-5">
    {gagalMemuat && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-2 border-gmnimerah-600 bg-gmnimerah-50 p-4"><p className="text-sm font-semibold text-hitam-800">Suara kader belum dapat dimuat. Coba muat ulang feed.</p><button type="button" onClick={() => router.refresh()} className="min-h-11 border-2 border-hitam-900 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wide text-hitam-900 hover:bg-hitam-900 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600">Coba lagi</button></div>}
    {gangguanInteraksi && <p role="alert" className="border-l-4 border-gmnimerah-600 bg-gmnimerah-50 p-3 text-sm font-semibold text-gmnimerah-700">{gangguanInteraksi}</p>}
    <form id="buat-suara" onSubmit={kirim} className="feed-composer relative overflow-hidden rounded-2xl border border-hitam-100 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-gmnimerah-700">Ruang berbagi kader</p><h2 className="mt-1 font-serif text-2xl font-bold tracking-tight text-hitam-900">Suarakan gagasanmu</h2></div>
        <span className={`font-mono text-[10px] font-bold uppercase tracking-widest ${isi.length > 900 ? "text-gmnimerah-700" : "text-hitam-400"}`} aria-live="polite">{isi.length}/1000</span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-hitam-600">Bagikan pengalaman, pandangan, atau pertanyaan yang membuka percakapan.</p>
      <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="Pemantik tulisan">
        <span className="mr-1 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-500">Mulai dari:</span>
        {PEMANTIK_SUARA.map((pemantik) => <button key={pemantik.label} type="button" onClick={() => { setIsi((lama) => `${lama.trim()}${lama.trim() ? "\n\n" : ""}${pemantik.isi}`.slice(0, 1000)); setError(null); setSukses(false); textareaRef.current?.focus(); }} className="min-h-9 border border-hitam-200 px-2.5 font-mono text-[9px] font-bold uppercase tracking-wide text-hitam-600 transition-colors hover:border-gmnimerah-500 hover:text-gmnimerah-700">{pemantik.label}</button>)}
      </div>
      <label htmlFor="isi-suara-kader" className="sr-only">Isi suara kader</label>
      <textarea ref={textareaRef} id="isi-suara-kader" value={isi} onChange={(e) => { setIsi(e.target.value); setError(null); setSukses(false); }} maxLength={1000} rows={5} placeholder="Apa yang sedang kamu pikirkan tentang rakyat, gerakan, atau isu hari ini?" className="mt-3 w-full resize-y rounded-xl border border-hitam-200 bg-kertas-50 px-4 py-4 text-sm leading-7 text-hitam-900 placeholder:text-hitam-400 transition-colors focus:border-gmnimerah-500 focus:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600" />
      <p className="mt-2 text-xs leading-relaxed text-hitam-500">Tulis dengan jelas dan saling menghormati. Hindari membagikan data pribadi orang lain.</p>
      {error && <p role="alert" className="mt-3 border-l-4 border-gmnimerah-600 bg-gmnimerah-50 p-3 text-sm font-semibold text-gmnimerah-700">{error}</p>}
      {sukses && <p role="status" className="mt-3 border-l-4 border-emerald-600 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">Suaramu sudah terbit dan tampil di feed.</p>}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <input ref={inputGambarRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" aria-label="Pilih gambar lampiran" onChange={(event) => void unggahGambar(event.target.files?.[0])} />
        <button type="button" disabled={memuatGambar} onClick={() => inputGambarRef.current?.click()} className="min-h-11 border-2 border-hitam-900 px-3 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-800 transition-colors hover:bg-kertas-100 disabled:opacity-50">{memuatGambar ? "Mengunggah gambar…" : gambarUrl ? "Ganti gambar" : "Lampirkan gambar"}</button>
        <span className="text-xs text-hitam-400">PNG, JPEG, WebP, atau GIF · Maks. 2 MB</span>
      </div>
      {gambarUrl && <div className="mt-3 flex items-start gap-3 border border-hitam-200 bg-kertas-100 p-2">
        <img src={gambarUrl} alt="Pratinjau lampiran suara kader" className="h-20 w-28 border border-hitam-200 bg-white object-contain" />
        <div className="flex-1"><p className="text-xs font-semibold text-hitam-700">Gambar siap dilampirkan.</p><button type="button" onClick={() => { setGambarUrl(null); if (inputGambarRef.current) inputGambarRef.current.value = ""; }} className="mt-2 min-h-9 font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 underline">Hapus gambar</button></div>
      </div>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-hitam-400">Minimal 3 karakter · Maksimal 1.000 karakter</span>
        <button disabled={memuat || memuatGambar || isi.trim().length < 3} className="min-h-11 rounded-lg bg-gmnimerah-600 px-5 py-2 font-sans text-xs font-bold tracking-wide text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-gmnimerah-700 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hitam-900 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-sm">{memuat ? "Menerbitkan..." : "Terbitkan suara"}</button>
      </div>
    </form>
    {feed.length > 0 && <section aria-label="Saring isi feed" className="-mx-1 overflow-x-auto px-1 pb-1">
      <div className="flex min-w-max gap-2" role="group" aria-label="Jenis aktivitas">
        {FILTER_FEED.map((filter) => {
          const aktif = jenisFilter === filter.id;
          return <button
            key={filter.id}
            type="button"
            aria-pressed={aktif}
            onClick={() => setJenisFilter(filter.id)}
            className={`min-h-10 rounded-full border px-4 font-sans text-xs font-semibold tracking-wide transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600 ${aktif ? "border-hitam-900 bg-hitam-900 text-white shadow-sm" : "border-hitam-200 bg-white/80 text-hitam-600 hover:border-hitam-400 hover:bg-white hover:text-hitam-900"}`}
          >
            {filter.label}<span className="ml-2 opacity-70">{jumlahPerJenis[filter.id]}</span>
          </button>;
        })}
      </div>
    </section>}
    {feed.length === 0 ? <div className="border-4 border-dashed border-hitam-200 bg-kertas-100 p-8 text-center"><p className="font-serif text-lg font-bold">{mengikuti ? "Belum ada aktivitas dari kader atau ruang yang kamu ikuti." : "Belum ada aktivitas di feed."}</p><p className="mt-1 text-sm text-hitam-500">{mengikuti ? "Temukan kader untuk diikuti atau gabung ke komunitas isu agar aktivitasnya muncul di sini." : "Jadilah kader pertama yang membuka percakapan."}</p>{mengikuti && <div className="mt-4 flex flex-wrap justify-center gap-2"><Link href="/cari" className="inline-flex min-h-11 items-center border-2 border-hitam-900 px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-900 hover:bg-hitam-900 hover:text-white">Temukan kader</Link><Link href="/dasbor/komunitas" className="inline-flex min-h-11 items-center border-2 border-hitam-300 px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-700 hover:border-hitam-900 hover:text-hitam-900">Jelajahi komunitas</Link></div>}</div> : feedTersaring.length === 0 ? <div className="border-2 border-dashed border-hitam-200 bg-kertas-100 p-6 text-center"><p className="font-serif text-lg font-bold">Belum ada {FILTER_FEED.find((filter) => filter.id === jenisFilter)?.label.toLowerCase()} di feed ini.</p><button type="button" onClick={() => setJenisFilter("semua")} className="mt-3 min-h-11 px-3 font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 underline">Tampilkan semua aktivitas</button></div> : feedTersaring.map((item) => item.jenis === "suara" ? (() => {
      const p = item.post;
      return <article id={`post-${p.id}`} key={`suara-${p.id}`} className="feed-card feed-card-suara rounded-2xl border border-hitam-100 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-hitam-200 hover:shadow-md sm:p-6">
      <div className="flex items-center gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden border-2 border-hitam-900 bg-hitam-900 font-serif font-bold text-white">{p.penulis.fotoProfil ? <img src={p.penulis.fotoProfil} alt={`Foto profil ${p.penulis.namaLengkap}`} className="h-full w-full object-cover" /> : p.penulis.namaLengkap.slice(0, 1)}</div><div className="min-w-0"><Link href={`/profil/${p.penulis.username}`} className="font-bold text-hitam-900 hover:text-gmnimerah-600">{p.penulis.namaLengkap}</Link><p className="font-mono text-[10px] uppercase tracking-widest text-hitam-400">@{p.penulis.username} · <time dateTime={p.createdAt} title={tanggal(p.createdAt)}>{waktu(p.createdAt)}</time>{p.penulis.daerahAsal ? ` · ${p.penulis.daerahAsal}` : ""}</p></div></div>
      <p className="mt-4 whitespace-pre-wrap text-[15px] leading-7 text-hitam-800">{p.isi}</p>
      {p.gambarUrl && <img src={p.gambarUrl} alt={`Lampiran dari ${p.penulis.namaLengkap}`} loading="lazy" className="mt-4 max-h-[32rem] w-full border border-hitam-200 object-contain" />}
      <div className="mt-5 flex flex-wrap gap-x-2 gap-y-1 border-t border-hitam-100 pt-3 font-sans text-xs font-semibold"><button type="button" disabled={memuatReaksi === p.id} aria-pressed={p.reaksiSaya} onClick={() => void reaksi(p.id)} className={p.reaksiSaya ? "min-h-10 rounded-lg bg-gmnimerah-50 px-3 text-gmnimerah-700 transition-colors disabled:opacity-50" : "min-h-10 rounded-lg px-3 text-hitam-500 transition-colors hover:bg-kertas-100 hover:text-gmnimerah-700 disabled:opacity-50"}>{memuatReaksi === p.id ? "Menyimpan…" : `Apresiasi ${p._count.reaksi}`}</button><button type="button" aria-expanded={komentarTerbuka === p.id} onClick={() => void bukaKomentar(p.id)} className="min-h-10 rounded-lg px-3 text-hitam-500 transition-colors hover:bg-kertas-100 hover:text-hitam-900">{memuatKomentarUntuk === p.id ? "Memuat komentar…" : `Komentar ${p._count.komentar}`}</button><button type="button" onClick={() => void bagikan(p.id, p.isi)} className="min-h-10 rounded-lg px-3 text-hitam-500 transition-colors hover:bg-kertas-100 hover:text-hitam-900">Bagikan</button><button type="button" onClick={() => void lapor(p.id)} className="ml-auto min-h-10 rounded-lg px-3 text-hitam-400 transition-colors hover:bg-gmnimerah-50 hover:text-gmnimerah-700">Lapor</button></div>
      {statusBagikan?.id === p.id && <p role="status" className="mt-2 text-xs font-semibold text-hitam-600">{statusBagikan.pesan}</p>}
      {komentarTerbuka === p.id && <div className="mt-4 border-t border-hitam-100 pt-4">
        {memuatKomentarUntuk === p.id && <p role="status" className="text-sm text-hitam-500">Memuat komentar…</p>}
        <div className="space-y-4">
          {(komentar[p.id] ?? []).map((k) => <div key={k.id} className="border-l-2 border-hitam-200 pl-3">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-600">{k.penulis.namaLengkap} · @{k.penulis.username}</p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-hitam-800">{k.isi}</p>
            <div className="mt-2 flex gap-3">
              <button type="button" onClick={() => { setBalasKe({ postinganId: p.id, komentarId: k.id, nama: k.penulis.namaLengkap }); setIsiKomentar(""); }} className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 hover:underline">Balas</button>
              <button type="button" disabled={memuatLaporanKomentar === k.id} onClick={() => laporKomentar(p.id, k.id)} className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-400 hover:text-gmnimerah-600 disabled:opacity-50">{memuatLaporanKomentar === k.id ? "Melaporkan..." : "Lapor"}</button>
            </div>
            {k.balasan.length > 0 && <div className="mt-3 space-y-3 border-l-2 border-hitam-100 pl-3">{k.balasan.map((balasan) => <div key={balasan.id}>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-600">{balasan.penulis.namaLengkap} · @{balasan.penulis.username}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-hitam-800">{balasan.isi}</p>
              <button type="button" disabled={memuatLaporanKomentar === balasan.id} onClick={() => laporKomentar(p.id, balasan.id)} className="mt-2 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-400 hover:text-gmnimerah-600 disabled:opacity-50">{memuatLaporanKomentar === balasan.id ? "Melaporkan..." : "Lapor"}</button>
            </div>)}</div>}
          </div>)}
        </div>
        {laporanKomentar?.id === p.id && <p role={laporanKomentar.error ? "alert" : "status"} className={`mt-3 text-sm font-semibold ${laporanKomentar.error ? "text-gmnimerah-700" : "text-hitam-600"}`}>{laporanKomentar.pesan}</p>}
        <div className="mt-4">
          {balasKe?.postinganId === p.id && <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-hitam-500"><span>Membalas {balasKe.nama}</span><button type="button" onClick={() => setBalasKe(null)} className="underline">Batal</button></div>}
          <div className="flex gap-2">
            <input value={isiKomentar} onChange={(e) => setIsiKomentar(e.target.value)} maxLength={1500} aria-label={balasKe?.postinganId === p.id ? `Balas komentar ${balasKe.nama}` : "Tulis komentar"} placeholder={balasKe?.postinganId === p.id ? `Balas ${balasKe.nama}...` : "Tulis komentar..."} className="min-w-0 flex-1 border-2 border-hitam-900 px-3 py-2 text-sm" />
            <button type="button" disabled={memuatKomentar || isiKomentar.trim().length < 3} onClick={() => kirimKomentar(p.id)} className="bg-gmnimerah-500 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-white disabled:opacity-50">{balasKe?.postinganId === p.id ? "Balas" : "Kirim"}</button>
          </div>
        </div>
      </div>}
      </article>;
    })() : item.item.jenis === "artikel" ? (
      <article key={`artikel-${item.id}`} className="feed-card feed-card-artikel rounded-2xl border border-hitam-100 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-6">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-600">
          Artikel · {item.item.kategori}
        </p>
        <h2 className="mt-2 font-serif text-2xl font-bold leading-snug tracking-tight text-hitam-900">
          <Link href={item.item.href} className="hover:text-gmnimerah-700">{item.item.judul}</Link>
        </h2>
        {item.item.ringkasan && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-hitam-600">{item.item.ringkasan}</p>}
        <p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-hitam-500">
          {item.item.penulis} · {tanggal(item.createdAt)}
        </p>
      </article>
    ) : item.item.jenis === "prompt" ? (
      <article key={`prompt-${item.id}`} className="feed-card feed-card-prompt rounded-2xl border border-gmnimerah-100 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-6">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-600">
          Prompt komunitas · {item.item.namaRuang}
        </p>
        <h2 className="mt-2 font-serif text-2xl font-bold leading-snug tracking-tight text-hitam-900">{item.item.pertanyaan}</h2>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[10px] uppercase tracking-widest text-hitam-500">
            Ditutup {tanggal(item.item.tutupAt)}
          </p>
          <Link href={item.item.href} className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 underline">
            Buka ruang dan jawab
          </Link>
        </div>
      </article>
    ) : (
      <article key={`acara-${item.id}`} className="feed-card feed-card-agenda rounded-2xl border border-hitam-100 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-6">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-600">
          Agenda komunitas · {item.item.namaRuang}
        </p>
        <h2 className="mt-2 font-serif text-2xl font-bold leading-snug tracking-tight text-hitam-900">{item.item.judul}</h2>
        <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-relaxed text-hitam-600">{item.item.deskripsi}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[10px] uppercase tracking-widest text-hitam-500">
            {waktuAcara(item.item.mulaiAt)} WIB{item.item.lokasi ? ` · ${item.item.lokasi}` : ""} · {item.item.jumlahRsvp} RSVP
          </p>
          <Link href={item.item.href} className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 underline">
            Lihat acara
          </Link>
        </div>
      </article>
    ))}
    {adaLagi && <div className="pt-2 text-center">
      <button type="button" disabled={memuatLagi} onClick={muatAktivitasLagi} className="min-h-12 border-2 border-hitam-900 bg-white px-6 font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-900 transition-colors hover:bg-hitam-900 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600 disabled:cursor-wait disabled:opacity-60">
        {memuatLagi ? "Memuat aktivitas…" : "Muat aktivitas lebih lama"}
      </button>
      <p className="mt-2 text-xs text-hitam-400">Urutan tetap berdasarkan waktu terbaru.</p>
    </div>}
  </div>;
}
