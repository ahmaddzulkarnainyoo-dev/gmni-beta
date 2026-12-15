"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { pesanRadar } from "@/lib/radar-errors";
import { RadarIntro } from "@/components/radar/RadarIntro";

type LaporanRingkas = {
  id: string;
  topik: string;
  mode: string;
  status: string;
  errorCode: string | null;
  createdAt: string;
  _count: { pola: number; sumber: number; catatanBahasa: number };
};
type Provider = { id: string; label: string; modelDefault: string };
type Konfigurasi = {
  hasKey: boolean;
  provider: string | null;
  model: string | null;
  updatedAt: string | null;
};

type FilterStatus = "SEMUA" | "PROSES" | "SELESAI" | "GAGAL";

const PANDUAN_PROVIDER: Record<string, { url: string; label: string }> = {
  OPENAI: { url: "https://developers.openai.com/api/docs/guides/api-keys", label: "panduan API key OpenAI" },
  GROQ: { url: "https://console.groq.com/docs/quickstart", label: "panduan Groq" },
  OPENROUTER: { url: "https://openrouter.ai/docs/quickstart", label: "panduan OpenRouter" },
  GOOGLE: { url: "https://aistudio.google.com/apikey", label: "halaman API key Google AI Studio" },
};

const STATUS: Record<string, string> = {
  PROSES: "Sedang dianalisis",
  SELESAI: "Selesai",
  GAGAL: "Gagal",
};
type Mode = "BEDAH_BAHASA" | "BANDINGKAN_SUMBER";
type DiscoveredSource = { title: string; url: string; publishedAt: string | null; source: string | null };
type ClusterPreview = { id: string; label: string; keywords: string[]; sourceUrls: string[]; reason?: string };
type ClusterSource = { url: string; title: string; date: string | null; index: number; fileName?: string | null };
type ClusterFailure = { url: string; errorCode: string };
type EvidenceView = "cluster" | "table" | "timeline";

function tanggal(nilai: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(nilai));
}

export function RadarDashboard({
  laporan,
  konfigurasi,
  providers,
  encryptionReady,
  databaseReady,
  initialShowIntro = true,
  workspace = false,
}: {
  laporan: LaporanRingkas[];
  konfigurasi: Konfigurasi;
  providers: Provider[];
  encryptionReady: boolean;
  databaseReady: boolean;
  initialShowIntro?: boolean;
  workspace?: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("BANDINGKAN_SUMBER");
  const [topik, setTopik] = useState("");
  const [urlsText, setUrlsText] = useState("");
  const [provider, setProvider] = useState(konfigurasi.provider ?? "OPENROUTER");
  const [model, setModel] = useState(
    konfigurasi.model ?? providers.find((item) => item.id === (konfigurasi.provider ?? "OPENROUTER"))?.modelDefault ?? "openai/gpt-4o-mini",
  );
  const [apiKey, setApiKey] = useState("");
  const [hasKey, setHasKey] = useState(konfigurasi.hasKey);
  const [busy, setBusy] = useState(false);
  const [busyKey, setBusyKey] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("SEMUA");
  const [showIntro, setShowIntro] = useState(initialShowIntro);
  const [discovered, setDiscovered] = useState<DiscoveredSource[]>([]);
  const [sourceFilter, setSourceFilter] = useState("");
  const [discovering, setDiscovering] = useState(false);
  const [clustering, setClustering] = useState(false);
  const [clusters, setClusters] = useState<ClusterPreview[]>([]);
  const [clusterSources, setClusterSources] = useState<ClusterSource[]>([]);
  const [clusterFailures, setClusterFailures] = useState<ClusterFailure[]>([]);
  const [duplicatesRemoved, setDuplicatesRemoved] = useState(0);
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, File>>({});
  const [evidenceView, setEvidenceView] = useState<EvidenceView>("cluster");

  const jumlahSelesai = laporan.filter((item) => item.status === "SELESAI").length;
  const jumlahProses = laporan.filter((item) => item.status === "PROSES").length;
  const jumlahBedahBahasa = laporan.filter((item) => item.mode === "BEDAH_BAHASA").length;
  const laporanTampil = filterStatus === "SEMUA" ? laporan : laporan.filter((item) => item.status === filterStatus);
  const jumlahUrl = urlsText.split(/\r?\n/).map((url) => url.trim()).filter(Boolean).length;
  const urlEntries = urlsText.split(/\r?\n/).map((url) => url.trim()).filter(Boolean);
  const uniqueUrls = [...new Set(urlEntries)];
  const duplicateCount = urlEntries.length - uniqueUrls.length;
  const invalidUrlCount = uniqueUrls.filter((url) => {
    try { return !new URL(url).protocol.startsWith("http"); } catch { return true; }
  }).length;
  const activeStage = clusters.length > 0 ? 2 : uniqueUrls.length > 0 ? 1 : 0;
  const discoveredFiltered = discovered.filter((item) => {
    const needle = sourceFilter.trim().toLowerCase();
    if (!needle) return true;
    return `${item.title} ${item.source ?? ""} ${item.url}`.toLowerCase().includes(needle);
  });

  function formDenganUnggahan(extra: Record<string, unknown> = {}) {
    const form = new FormData();
    let uploadIndex = 0;
    const uploads = uniqueUrls.flatMap((url) => {
      const file = uploadedFiles[url];
      if (!file) return [];
      const fileKey = `upload-${uploadIndex++}`;
      form.append(fileKey, file);
      return [{ url, fileKey }];
    });
    form.append("urls", JSON.stringify(uniqueUrls));
    form.append("uploads", JSON.stringify(uploads));
    for (const [key, value] of Object.entries(extra)) if (value !== undefined) form.append(key, typeof value === "string" ? value : JSON.stringify(value));
    return form;
  }

  async function susunCluster() {
    if (uniqueUrls.length < 2) { setError("Pilih minimal dua sumber sebelum menyusun cluster."); return; }
    setClustering(true); setError(""); setMessage("Membaca sumber dan menyusun cluster awal…");
    try {
      const response = await fetch("/api/radar/cluster", { method: "POST", body: formDenganUnggahan() });
      const data = await response.json() as { clusters?: ClusterPreview[]; sources?: ClusterSource[]; failed?: ClusterFailure[]; duplicatesRemoved?: number; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Cluster belum dapat disusun.");
      setClusters(data.clusters ?? []); setClusterSources(data.sources ?? []); setClusterFailures(data.failed ?? []); setDuplicatesRemoved(data.duplicatesRemoved ?? 0); setEvidenceView("cluster"); setMessage("Cluster awal selesai. Periksa sumbernya sebelum menjalankan analisis AI.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Cluster belum dapat disusun."); setMessage(""); }
    finally { setClustering(false); }
  }

  async function cariSumber() {
    if (!topik.trim()) { setError("Isi isu atau pertanyaan dulu sebelum mencari sumber."); return; }
    setDiscovering(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/radar/discover?q=${encodeURIComponent(topik.trim())}`);
      const data = await response.json() as { items?: DiscoveredSource[]; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Sumber belum dapat diambil.");
      const items = data.items ?? [];
      setDiscovered(items);
      // Discovery is the default path: the user should not need to copy URLs.
      // Keep manual sources intact when they already started curating a set.
      if (items.length && uniqueUrls.length === 0) setUrlsText(items.map((item) => item.url).join("\n"));
      if (!items.length) setMessage("Belum ada sumber yang cocok. Coba perluas kata kunci isu.");
      else setMessage(`${items.length} sumber ditemukan dan dipilih. Kamu masih bisa menghapus atau menambah sumber sebelum membuat cluster.`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Sumber belum dapat diambil."); }
    finally { setDiscovering(false); }
  }

  function pakaiSumber(url: string) {
    const next = [...new Set([...uniqueUrls, url])].slice(0, 10);
    setUrlsText(next.join("\n"));
    setClusters([]);
    setError("");
  }

  function pakaiSemuaSumber() {
    const next = [...new Set([...uniqueUrls, ...discovered.map((item) => item.url)])].slice(0, 10);
    setUrlsText(next.join("\n"));
    setClusters([]);
    setError("");
    setMessage(`${next.length} sumber siap dibaca.`);
  }

  function toggleSumber(url: string) {
    if (uniqueUrls.includes(url)) {
      setUrlsText(uniqueUrls.filter((item) => item !== url).join("\n"));
      setClusters([]);
      return;
    }
    pakaiSumber(url);
  }

  if (showIntro) return <RadarIntro onStart={() => router.push("/dasbor/radar/ruang")} />;

  async function buatAnalisis(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const urls = [...new Set(urlsText.split(/\r?\n/).map((url) => url.trim()).filter(Boolean))];
    if (mode === "BEDAH_BAHASA" ? urls.length !== 1 : urls.length < 2 || urls.length > 10) {
      setError(mode === "BEDAH_BAHASA"
        ? "Bedah Bahasa membutuhkan tepat 1 URL artikel."
        : "Bandingkan Sumber membutuhkan 2 sampai 10 URL, satu URL per baris.");
      return;
    }
    if (mode === "BANDINGKAN_SUMBER" && clusters.length === 0) {
      setError("Susun cluster awal dulu agar peta narasi yang kamu lihat menjadi bagian dari hasil analisis.");
      return;
    }
    setBusy(true);
    setMessage("Mengambil sumber dan menyusun analisis. Proses ini dapat memerlukan hingga satu menit.");
    try {
      const response = await fetch("/api/radar", {
        method: "POST",
        body: formDenganUnggahan({ mode, topik, previewClusters: mode === "BANDINGKAN_SUMBER" ? clusters : undefined }),
      });
      const data = await response.json() as { id?: string; error?: string };
      if (!response.ok || !data.id) throw new Error(data.error ?? "Analisis gagal dibuat.");
      router.push(`/dasbor/radar/analisis/${data.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Analisis gagal dibuat.");
      setMessage("");
    } finally {
      setBusy(false);
    }
  }

  async function simpanKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusyKey(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/radar/key", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ provider, model, apiKey }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Pengaturan API AI gagal disimpan.");
      setHasKey(true);
      setApiKey("");
      setMessage("Koneksi berhasil dan API key tersimpan terenkripsi.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Pengaturan API AI gagal disimpan.");
    } finally {
      setBusyKey(false);
    }
  }

  async function hapusKey() {
    setBusyKey(true);
    setError("");
    try {
      const response = await fetch("/api/radar/key", { method: "DELETE" });
      if (!response.ok) throw new Error("API key gagal dihapus.");
      setHasKey(false);
      setMessage("API key sudah dihapus.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "API key gagal dihapus.");
    } finally {
      setBusyKey(false);
    }
  }

  return (
    <div className={workspace ? "radar-workspace-shell space-y-8 pb-12" : "space-y-8 pb-12"}>
      {workspace && (
        <header className="radar-workspace-header">
          <div>
            <p className="radar-workspace-kicker">Ruang analisis</p>
            <h1 className="font-serif text-2xl font-bold text-hitam-900">Radar Narasi</h1>
          </div>
          <Link href="/dasbor/radar" className="radar-workspace-back">← Kembali ke pengantar</Link>
        </header>
      )}
      <button type="button" onClick={() => setShowIntro(true)} className="font-mono text-[10px] uppercase tracking-[0.18em] text-hitam-500 underline decoration-hitam-300 underline-offset-4 hover:text-gmnimerah-700">← Tentang Radar Narasi</button>
      <section aria-label="Tahapan analisis" className="overflow-hidden border border-hitam-900 bg-hitam-900 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 px-4 py-3 sm:px-6">
          <div><p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#c49a55]">Radar workspace / P1</p><p className="mt-1 text-xs text-white/65">Bangun konteks sebelum menarik kesimpulan.</p></div>
          <span className="rounded-full border border-white/20 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-white/70">Tahap {String(activeStage + 1).padStart(2, "0")} dari 04</span>
        </div>
        <ol className="grid grid-cols-2 divide-x divide-y divide-white/15 sm:grid-cols-4 sm:divide-y-0">
          {[
            ["01", "Pertanyaan", activeStage === 0 ? "Aktif" : "Selesai"],
            ["02", "Sumber", activeStage === 1 ? "Aktif" : "Berikutnya"],
            ["03", "Cluster", activeStage === 2 ? "Aktif" : activeStage > 2 ? "Selesai" : "Berikutnya"],
            ["04", "Pendalaman", "Berikutnya"],
          ].map(([number, label, status], index) => (
            <li key={number} className={`min-h-20 p-4 ${index === activeStage ? "bg-[#c49a55] text-hitam-900" : index < activeStage ? "bg-white/10 text-white/80" : "text-white/55"}`}>
              <span className="font-mono text-[10px] opacity-75">{number} / {status}</span>
              <strong className="mt-2 block font-serif text-base font-medium">{label}</strong>
            </li>
          ))}
        </ol>
      </section>
      <header className="border-b-2 border-hitam-900 pb-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-gmnimerah-700">Ruang kajian kader · Literasi media</p>
        <div className="mt-2 grid gap-5 md:grid-cols-[minmax(0,1fr)_16rem] md:items-end">
          <div>
            <h1 className="font-serif text-4xl font-bold tracking-tight text-hitam-900 sm:text-5xl">Radar Narasi</h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-hitam-600">
              Baca bagaimana sebuah isu dibingkai. Temukan pilihan kata, lihat bukti kutipannya, pertimbangkan pembacaan lain, lalu tentukan apa yang perlu diverifikasi.
            </p>
          </div>
          <p className="border-l-2 border-gmnimerah-600 bg-kertas-100 px-4 py-3 font-serif text-sm italic leading-6 text-hitam-700">
            Bukan alat untuk memvonis media. Alat untuk membaca lebih kritis.
          </p>
        </div>
      </header>

      <section aria-label="Ringkasan Radar" className="grid grid-cols-2 gap-px border border-hitam-200 bg-hitam-200 sm:grid-cols-4">
        {[
          ["Total kajian", laporan.length.toString()],
          ["Selesai", jumlahSelesai.toString()],
          ["Diproses", jumlahProses.toString()],
          ["Bedah bahasa", jumlahBedahBahasa.toString()],
        ].map(([label, value]) => (
          <div key={label} className="bg-white px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-widest text-hitam-500">{label}</p>
            <p className="mt-1 font-serif text-2xl font-bold text-hitam-900">{value}</p>
          </div>
        ))}
      </section>

      {(error || message) && (
        <p role={error ? "alert" : "status"} className={`${workspace ? "radar-workspace-snackbar" : "border-l-4 px-4 py-3"} text-sm ${error ? "border-gmnimerah-600 bg-gmnimerah-50 text-gmnimerah-800" : "border-green-700 bg-green-50 text-green-900"}`}>
          {error || message}
        </p>
      )}

      {!databaseReady && (
        <section role="alert" className="border-l-4 border-gmnimerah-600 bg-gmnimerah-50 px-4 py-3 text-sm text-gmnimerah-900">
          <h2 className="font-semibold">Database Radar belum siap</h2>
          <p className="mt-1">Riwayat dan pengaturan Radar belum dapat dimuat. Pastikan database production aktif dan migration Radar terbaru sudah diterapkan, termasuk <code>20261210000000_radar_bedah_bahasa</code>, lalu muat ulang halaman.</p>
        </section>
      )}

      <section className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
        <form onSubmit={buatAnalisis} className="space-y-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-hitam-900">Analisis baru</h2>
            <p className="mt-1 text-sm text-hitam-600">Mulai dari pertanyaan yang bisa diuji. Radar akan menjaga setiap pembacaan tetap terhubung ke sumber.</p>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-hitam-800">Pilih metode</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {([ 
                ["BEDAH_BAHASA", "Bedah Bahasa & Framing", "Satu artikel · kutipan, tafsir, dan langkah verifikasi"],
                ["BANDINGKAN_SUMBER", "Bandingkan Sumber", "Dua sampai sepuluh artikel · persamaan dan perbedaan narasi"],
              ] as const).map(([value, title, description]) => (
                <label key={value} className="cursor-pointer">
                  <input type="radio" name="mode-radar" value={value} checked={mode === value} onChange={() => {
                    setMode(value);
                    setError("");
                  }} className="peer sr-only" />
                  <span className="block h-full border border-hitam-300 bg-white p-3 transition-colors peer-checked:border-gmnimerah-700 peer-checked:bg-gmnimerah-50 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-gmnimerah-700">
                    <span className="block font-serif text-base font-bold text-hitam-900">{title}</span>
                    <span className="mt-1 block text-xs leading-5 text-hitam-600">{description}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <p className="border-l-2 border-hitam-300 bg-kertas-100 px-3 py-2 text-xs leading-5 text-hitam-700">
            {mode === "BEDAH_BAHASA"
              ? "Bedah Bahasa menandai pilihan kata dan framing yang terlihat dalam teks. Ini bukan detektor niat, fakta salah, atau propaganda."
              : "Perbandingan menunjukkan perbedaan penekanan antartulisan, bukan menentukan media mana yang benar."}
          </p>
          <label className="block text-sm font-semibold text-hitam-800">
            {mode === "BEDAH_BAHASA" ? "Isu atau pertanyaan yang ingin dibaca" : "Topik yang ingin dibandingkan"}
            <input required maxLength={160} value={topik} onChange={(event) => setTopik(event.target.value)} className="mt-1 min-h-11 w-full border border-hitam-300 bg-white px-3 text-hitam-900 outline-none focus:border-gmnimerah-600" placeholder="Contoh: bagaimana kebijakan pangan dibingkai?" />
          </label>
          {mode === "BANDINGKAN_SUMBER" && (
            <div className="flex flex-wrap items-center gap-3 border-l-2 border-[#c49a55] bg-kertas-100 px-3 py-3">
              <button type="button" onClick={cariSumber} disabled={discovering || !topik.trim()} className="min-h-10 rounded-full border border-hitam-900 bg-hitam-900 px-4 text-sm font-semibold text-white hover:bg-gmnimerah-700 disabled:cursor-not-allowed disabled:opacity-50">{discovering ? "Menarik berita…" : "Tarik 10 berita"}</button>
              <span className="max-w-md text-xs leading-5 text-hitam-600">Tulis isu saja. Radar mengambil kandidat berita publik secara otomatis; kamu tetap memegang kendali untuk memilih sumber.</span>
            </div>
          )}
          {discovered.length > 0 && mode === "BANDINGKAN_SUMBER" && (
            <section aria-label="Hasil pencarian sumber" className="border border-hitam-200 bg-white p-3">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-serif text-base font-bold text-hitam-900">Berita yang ditemukan</h3><p className="mt-1 text-xs text-hitam-600">Pilih atau hapus sumber langsung dari daftar.</p></div><button type="button" onClick={pakaiSemuaSumber} className="rounded-full border border-hitam-300 px-3 py-1.5 text-xs font-semibold text-hitam-800 hover:border-gmnimerah-600 hover:text-gmnimerah-700">Pilih semua ({discovered.length})</button></div>
              <div className="mt-3 flex flex-wrap items-center gap-2"><label className="min-w-[12rem] flex-1"><span className="sr-only">Filter media atau judul</span><input value={sourceFilter} onChange={(event) => setSourceFilter(event.target.value)} className="min-h-9 w-full border border-hitam-200 px-3 text-xs text-hitam-900 outline-none focus:border-gmnimerah-600" placeholder="Filter media atau judul…" /></label><span className="font-mono text-[10px] uppercase tracking-wider text-hitam-500">{discoveredFiltered.length}/{discovered.length} tampil</span></div>
              <ul className="mt-2 divide-y divide-hitam-100">{discoveredFiltered.map((item) => <li key={item.url} className="flex items-start justify-between gap-3 py-3"><div className="min-w-0"><p className="text-sm font-semibold leading-5 text-hitam-900">{item.title}</p><p className="mt-1 truncate font-mono text-[10px] text-hitam-500">{item.source ?? new URL(item.url).hostname}</p></div><button type="button" onClick={() => toggleSumber(item.url)} disabled={!uniqueUrls.includes(item.url) && uniqueUrls.length >= 10} className="shrink-0 rounded-full border border-hitam-300 px-3 py-1.5 text-xs font-semibold text-hitam-800 hover:border-gmnimerah-600 hover:text-gmnimerah-700 disabled:cursor-not-allowed disabled:opacity-45">{uniqueUrls.includes(item.url) ? "Hapus" : "Pilih"}</button></li>)}</ul>
            </section>
          )}
          {mode === "BANDINGKAN_SUMBER" && uniqueUrls.length >= 2 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border border-hitam-200 bg-white p-3"><div><p className="font-semibold text-hitam-900">Tahap berikutnya: bentuk peta narasi</p><p className="mt-1 text-xs text-hitam-600">URL dan isi duplikat disaring, lalu artikel dikelompokkan dari kemiripan kosakata yang terukur. Hubungan cluster tidak membuktikan koordinasi.</p></div><button type="button" onClick={susunCluster} disabled={clustering} className="min-h-10 rounded-full border border-hitam-900 px-4 text-sm font-semibold text-hitam-900 hover:bg-kertas-100 disabled:opacity-50">{clustering ? "Menyusun…" : "Susun cluster awal"}</button></div>
          )}
          {clusters.length > 0 && mode === "BANDINGKAN_SUMBER" && (
            <section aria-label="Pratinjau cluster narasi" className="border border-hitam-900 bg-hitam-900 p-4 text-white">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div><p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#c49a55]">Tahap 03 / cluster</p><h3 className="mt-1 font-serif text-xl">Peta narasi awal</h3></div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-white/60">{clusters.length} cluster · {clusterSources.length} sumber</span>
              </div>
              {duplicatesRemoved > 0 && <p className="mt-3 text-xs text-white/65">{duplicatesRemoved} artikel duplikat dikeluarkan agar tidak dihitung berulang.</p>}
              {clusterFailures.length > 0 && <p role="alert" className="mt-3 border-l-2 border-red-300 bg-red-950/40 px-3 py-2 text-xs leading-5 text-red-100">{clusterFailures.length} sumber tidak masuk peta karena gagal dibaca. Periksa URL sebelum melanjutkan.</p>}
              <div className="mt-4 flex flex-wrap gap-1 border-b border-white/15 pb-2" role="tablist" aria-label="Cara melihat bukti">
                {([["cluster", "Peta cluster"], ["table", "Tabel sumber"], ["timeline", "Linimasa"]] as const).map(([value, label]) => <button key={value} type="button" role="tab" aria-selected={evidenceView === value} onClick={() => setEvidenceView(value)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${evidenceView === value ? "bg-[#c49a55] text-hitam-900" : "text-white/70 hover:bg-white/10"}`}>{label}</button>)}
              </div>
              {evidenceView === "cluster" && <div className="mt-3 grid gap-2 sm:grid-cols-2">{clusters.map((cluster) => <div key={cluster.id} className="border border-white/15 bg-white/5 p-3"><p className="font-semibold text-[#c49a55]">{cluster.label}</p><p className="mt-1 text-xs text-white/75">{cluster.sourceUrls.length} sumber · {cluster.keywords.slice(0, 5).join(" · ") || "belum ada kata kunci"}</p><p className="mt-2 text-xs leading-5 text-white/60">{cluster.reason}</p><div className="mt-2 h-1 overflow-hidden bg-white/10"><div className="h-full bg-[#c49a55]" style={{ width: `${Math.min(100, Math.max(18, cluster.sourceUrls.length / Math.max(1, clusterSources.length) * 100))}%` }} /></div></div>)}</div>}
              {evidenceView === "table" && <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[32rem] text-left text-xs"><thead className="border-b border-white/20 text-white/55"><tr><th className="py-2 pr-3 font-mono font-normal uppercase tracking-wider">Sumber</th><th className="py-2 pr-3 font-mono font-normal uppercase tracking-wider">Tanggal</th><th className="py-2 font-mono font-normal uppercase tracking-wider">URL</th></tr></thead><tbody className="divide-y divide-white/10">{clusterSources.map((source) => <tr key={source.url}><td className="py-2 pr-3 font-medium text-white/90">{source.title}{source.fileName && <span className="mt-1 block text-[10px] font-normal text-[#c49a55]">Dari file unggahan: {source.fileName} · belum diverifikasi terhadap URL</span>}</td><td className="py-2 pr-3 text-white/65">{source.date ? tanggal(source.date) : "—"}</td><td className="max-w-[12rem] truncate py-2 text-white/50">{source.url}</td></tr>)}</tbody></table></div>}
              {evidenceView === "timeline" && <ol className="mt-3 space-y-3 border-l border-[#c49a55]/60 pl-4">{[...clusterSources].sort((a, b) => (a.date ?? "").localeCompare(b.date ?? "")).map((source) => <li key={source.url} className="relative"><span className="absolute -left-[1.3rem] top-1.5 h-2 w-2 rounded-full bg-[#c49a55]" /><p className="font-mono text-[10px] text-[#c49a55]">{source.date ? tanggal(source.date) : "Tanggal tidak tersedia"}</p><p className="mt-1 text-sm text-white/85">{source.title}</p></li>)}</ol>}
              <p className="mt-4 border-t border-white/15 pt-3 text-[11px] leading-5 text-white/60">Peta ini adalah alat eksplorasi berbasis kemiripan kosakata, bukan bukti koordinasi, bot, atau niat. Buka artikel asal sebelum menarik kesimpulan.</p>
            </section>
          )}
          <div className="block text-sm font-semibold text-hitam-800">
            <label id="radar-urls-label" htmlFor="radar-urls">{mode === "BEDAH_BAHASA" ? "URL artikel" : "Sumber terpilih (opsional diedit manual)"}</label>
            <textarea id="radar-urls" aria-labelledby="radar-urls-label" required={mode === "BEDAH_BAHASA"} rows={mode === "BEDAH_BAHASA" ? 3 : 5} value={urlsText} onChange={(event) => { setUrlsText(event.target.value); setClusters([]); }} className="mt-1 w-full border border-hitam-300 bg-white px-3 py-2 font-mono text-xs text-hitam-900 outline-none focus:border-gmnimerah-600" placeholder={mode === "BEDAH_BAHASA" ? "https://media.id/berita-yang-ingin-dibaca" : "Sumber akan muncul otomatis setelah kamu menarik berita…"} />
            <span className="mt-1 block font-normal text-hitam-500">
              {mode === "BEDAH_BAHASA" ? `${Math.min(jumlahUrl, 1)}/1 artikel` : `${jumlahUrl}/10 artikel · minimal 2`}
              {" · "}Gunakan halaman web publik yang bisa dibaca tanpa login.
            </span>
            {uniqueUrls.length > 0 && (
              <div className="mt-3 space-y-3 border border-hitam-200 bg-kertas-100 p-3">
                <div><p className="text-sm font-semibold text-hitam-900">Jika artikel gagal dibaca</p><p className="mt-1 text-xs leading-5 text-hitam-600">Unggah salinan artikel untuk dipakai hanya sebagai cadangan. Simpan halaman berita sebagai PDF (Ctrl+P → Simpan sebagai PDF), atau unggah teks polos .txt. Maksimal 3 MB per file, 4 MB total, 30 halaman; PDF harus memiliki teks yang bisa diseleksi. PDF hasil scan/foto belum didukung.</p></div>
                {uniqueUrls.map((url) => (
                  <div key={url} className="block border-t border-hitam-200 pt-2 text-xs text-hitam-700">
                    <span className="block truncate font-mono text-[10px] text-hitam-500">{url}</span>
                    <input type="file" accept=".pdf,.txt,application/pdf,text/plain" aria-label={`File artikel cadangan untuk ${url}`} onChange={(event) => {
                      const file = event.target.files?.[0];
                      setUploadedFiles((current) => {
                        const next = { ...current };
                        if (file) next[url] = file; else delete next[url];
                        return next;
                      });
                    }} className="mt-1 block w-full text-xs" />
                    {uploadedFiles[url] && <span className="mt-1 block">File cadangan: {uploadedFiles[url].name} <button type="button" onClick={() => setUploadedFiles((current) => { const next = { ...current }; delete next[url]; return next; })} className="ml-2 underline">Hapus</button></span>}
                  </div>
                ))}
                <p className="text-[11px] leading-5 text-hitam-500">Isi file digunakan hanya bila URL gagal dibaca. Radar tidak memeriksa apakah file sama dengan artikel di URL; laporan akan menandainya sebagai unggahan pengguna.</p>
              </div>
            )}
            {mode === "BANDINGKAN_SUMBER" && urlEntries.length > 0 && (
              <div className="mt-3 grid gap-2 border border-hitam-200 bg-kertas-100 p-3 text-xs text-hitam-700 sm:grid-cols-3">
                <div><span className="block font-mono text-[10px] uppercase tracking-wider text-hitam-500">Unik</span><strong className="mt-1 block text-base text-hitam-900">{uniqueUrls.length}/10</strong></div>
                <div><span className="block font-mono text-[10px] uppercase tracking-wider text-hitam-500">Duplikat</span><strong className={`mt-1 block text-base ${duplicateCount ? "text-gmnimerah-700" : "text-hitam-900"}`}>{duplicateCount}</strong></div>
                <div><span className="block font-mono text-[10px] uppercase tracking-wider text-hitam-500">Format gagal</span><strong className={`mt-1 block text-base ${invalidUrlCount ? "text-gmnimerah-700" : "text-hitam-900"}`}>{invalidUrlCount}</strong></div>
                <p className="sm:col-span-3 border-t border-hitam-200 pt-2 leading-5">Radar menyimpan URL unik dan menandai sumber yang gagal diambil. Perbedaan narasi selalu ditampilkan bersama sumber asalnya.</p>
              </div>
            )}
          </div>
          <button type="submit" disabled={busy || !hasKey || !encryptionReady || !databaseReady} className="min-h-11 border border-hitam-900 bg-hitam-900 px-5 font-semibold text-white transition-colors hover:bg-gmnimerah-700 disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? "Membaca artikel…" : mode === "BEDAH_BAHASA" ? "Bedah artikel" : "Bandingkan artikel"}
          </button>
          {!hasKey && databaseReady && <p className="text-sm text-gmnimerah-700">Atur API key AI sebelum memulai analisis.</p>}
          {mode === "BANDINGKAN_SUMBER" && clusters.length === 0 && uniqueUrls.length >= 2 && <p className="text-sm text-gmnimerah-700">Susun cluster awal sebelum menjalankan analisis agar hasilnya konsisten dengan peta narasi.</p>}
          {hasKey && !encryptionReady && <p className="text-sm text-gmnimerah-700">Pengelola situs perlu memulihkan konfigurasi keamanan Radar sebelum analisis bisa dilanjutkan.</p>}
          {busy && <p role="status" aria-live="polite" className="text-sm text-hitam-600">{message}</p>}
        </form>

        <details className="h-fit border-t-2 border-gmnimerah-600 pt-4" open={!hasKey}>
          <summary className="cursor-pointer font-serif text-xl font-bold text-hitam-900">Pengaturan API AI</summary>
          <p className="mt-2 text-sm leading-6 text-hitam-600">Untuk memakai Radar, hubungkan akun salah satu penyedia AI. Ikuti tiga langkah ini:</p>
          <ol className="mt-2 list-inside list-decimal space-y-1 text-sm leading-6 text-hitam-700">
            <li>Pilih penyedia, lalu buka {PANDUAN_PROVIDER[provider]?.label ?? "panduan penyedia"}.</li>
            <li>Di situs penyedia, buat API key dan salin. API key adalah kata sandi khusus untuk aplikasi.</li>
            <li>Kembali ke sini, biarkan nama model bawaan, tempel API key, lalu pilih <strong>Uji dan simpan key</strong>.</li>
          </ol>
          <p className="mt-2 text-xs leading-5 text-hitam-500">Jangan kirim API key ke chat atau orang lain, dan jangan masukkan sandi akun/ChatGPT. Simpan key secara terenkripsi di Radar. Penyedia AI dapat menerapkan batas atau biaya penggunaan; cek aturan akunmu atau minta bantuan pengelola sebelum memakai.</p>
          <p className="mt-2 text-xs text-hitam-500">Key hanya diuji saat disimpan dan disimpan terenkripsi di server; Radar tidak menampilkannya lagi setelah tersimpan.</p>
          <form onSubmit={simpanKey} className="mt-4 space-y-3">
            <label className="block text-sm font-semibold text-hitam-800">
              Penyedia
              <select value={provider} onChange={(event) => {
                const next = event.target.value;
                setProvider(next);
                setModel(providers.find((item) => item.id === next)?.modelDefault ?? "");
              }} className="mt-1 min-h-11 w-full border border-hitam-300 bg-white px-3 text-hitam-900">
                {providers.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </label>
            {PANDUAN_PROVIDER[provider] && <p className="-mt-2 text-xs text-hitam-600"><a href={PANDUAN_PROVIDER[provider].url} target="_blank" rel="noreferrer" className="font-semibold text-gmnimerah-700 underline underline-offset-2">Buka {PANDUAN_PROVIDER[provider].label} ↗</a></p>}
            <label className="block text-sm font-semibold text-hitam-800">
              Nama model <span className="font-normal text-hitam-500">(sudah disarankan)</span>
              <input required maxLength={120} pattern="[a-zA-Z0-9._:/-]+" value={model} onChange={(event) => setModel(event.target.value)} className="mt-1 min-h-11 w-full border border-hitam-300 bg-white px-3 font-mono text-sm text-hitam-900" />
              <span className="mt-1 block font-normal text-hitam-500">Kalau belum tahu model itu apa, biarkan nilai yang terisi otomatis. Pilihan penyedia akan mengatur saran model.</span>
            </label>
            <button type="button" onClick={() => setModel(providers.find((item) => item.id === provider)?.modelDefault ?? "")} className="-mt-2 text-xs font-semibold text-gmnimerah-700 underline underline-offset-2">Pakai lagi nama model bawaan</button>
            <label className="block text-sm font-semibold text-hitam-800">
              API key {hasKey && <span className="font-normal text-hitam-500">(isi hanya untuk mengganti)</span>}
              <input required type="password" autoComplete="new-password" value={apiKey} onChange={(event) => setApiKey(event.target.value)} aria-describedby="radar-api-key-help" className="mt-1 min-h-11 w-full border border-hitam-300 bg-white px-3 font-mono text-sm text-hitam-900" />
              <span id="radar-api-key-help" className="mt-1 block font-normal text-hitam-500">Tempel key yang baru disalin dari penyedia. Jangan tempel kata sandi akun biasa.</span>
            </label>
            <button type="submit" disabled={busyKey || !encryptionReady || !databaseReady} className="min-h-10 border border-hitam-900 px-4 text-sm font-semibold text-hitam-900 hover:bg-kertas-100 disabled:opacity-50">
              {busyKey ? "Menguji koneksi…" : "Uji dan simpan key"}
            </button>
            {hasKey && <button type="button" disabled={busyKey} onClick={hapusKey} className="ml-3 min-h-10 px-2 text-sm font-semibold text-gmnimerah-700 underline underline-offset-2">Hapus key</button>}
            {!encryptionReady && <p role="status" className="border-l-2 border-gmnimerah-600 pl-3 text-sm text-gmnimerah-800">Pengaturan keamanan Radar belum disiapkan pengelola situs. Atur <code>RADAR_ENCRYPTION_KEY</code> dengan nilai acak base64 dari 32 byte pada environment server (termasuk Vercel), lalu deploy ulang.</p>}
            <p className="text-xs text-hitam-500">Status: {!databaseReady ? "Belum dapat diperiksa" : hasKey ? `Key tersedia${konfigurasi.updatedAt ? ` · diperbarui ${tanggal(konfigurasi.updatedAt)}` : ""}` : "Belum ada key"}</p>
          </form>
        </details>
      </section>

      <section className="border-t border-hitam-300 pt-5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-serif text-xl font-bold text-hitam-900">Riwayat analisis</h2>
          <div className="flex items-center gap-2">
            <label htmlFor="radar-status" className="sr-only">Filter status</label>
            <select id="radar-status" value={filterStatus} onChange={(event) => setFilterStatus(event.target.value as FilterStatus)} className="border border-hitam-300 bg-white px-2 py-1 font-mono text-[10px] uppercase text-hitam-700">
              <option value="SEMUA">Semua</option>
              <option value="PROSES">Diproses</option>
              <option value="SELESAI">Selesai</option>
              <option value="GAGAL">Gagal</option>
            </select>
            <span className="font-mono text-xs text-hitam-500">{laporanTampil.length}/20</span>
          </div>
        </div>
        {laporan.length === 0 ? (
          <p className="mt-4 border-y border-hitam-200 py-6 text-sm text-hitam-600">Belum ada laporan. Mulai dari topik yang sedang kamu kaji.</p>
        ) : laporanTampil.length === 0 ? (
          <p className="mt-4 border-y border-hitam-200 py-6 text-sm text-hitam-600">Tidak ada kajian dengan status ini.</p>
        ) : (
          <ul className="mt-3 divide-y divide-hitam-200">
            {laporanTampil.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 py-4">
                <div className="min-w-0">
                  <Link href={`/dasbor/radar/analisis/${item.id}`} className="font-semibold text-hitam-900 underline decoration-hitam-300 underline-offset-4 hover:text-gmnimerah-700">{item.topik}</Link>
                  <p className="mt-1 text-xs text-hitam-500">
                    {tanggal(item.createdAt)} · {item.mode === "BEDAH_BAHASA" ? "Bedah bahasa" : "Bandingkan sumber"} · {item._count.sumber} artikel
                    {item.mode === "BEDAH_BAHASA" ? ` · ${item._count.catatanBahasa} catatan` : ` · ${item._count.pola} pola`}
                  </p>
                  {item.status === "GAGAL" && <p className="mt-1 text-xs text-gmnimerah-700">{pesanRadar(item.errorCode)}</p>}
                </div>
                <span className={`border px-2 py-1 font-mono text-[10px] uppercase tracking-wide ${item.status === "SELESAI" ? "border-green-700/40 text-green-800" : item.status === "GAGAL" ? "border-gmnimerah-500/50 text-gmnimerah-700" : "border-hitam-300 text-hitam-600"}`}>{STATUS[item.status] ?? item.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
