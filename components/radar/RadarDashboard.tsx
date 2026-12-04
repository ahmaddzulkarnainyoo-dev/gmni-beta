"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { pesanRadar } from "@/lib/radar-errors";

type LaporanRingkas = {
  id: string;
  topik: string;
  status: string;
  errorCode: string | null;
  createdAt: string;
  _count: { pola: number; sumber: number };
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
}: {
  laporan: LaporanRingkas[];
  konfigurasi: Konfigurasi;
  providers: Provider[];
  encryptionReady: boolean;
  databaseReady: boolean;
}) {
  const router = useRouter();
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

  const jumlahSelesai = laporan.filter((item) => item.status === "SELESAI").length;
  const jumlahProses = laporan.filter((item) => item.status === "PROSES").length;
  const laporanTampil = filterStatus === "SEMUA" ? laporan : laporan.filter((item) => item.status === filterStatus);
  const jumlahUrl = urlsText.split(/\r?\n/).map((url) => url.trim()).filter(Boolean).length;

  async function buatAnalisis(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const urls = [...new Set(urlsText.split(/\r?\n/).map((url) => url.trim()).filter(Boolean))];
    if (urls.length < 1 || urls.length > 5) {
      setError("Masukkan 1 sampai 5 URL, satu URL per baris.");
      return;
    }
    setBusy(true);
    setMessage("Mengambil sumber dan menyusun analisis. Proses ini dapat memerlukan hingga satu menit.");
    try {
      const response = await fetch("/api/radar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ topik, urls }),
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
    <div className="space-y-8 pb-12">
      <header className="border-b-2 border-hitam-900 pb-5">
        <p className="font-mono text-[11px] uppercase tracking-widest text-gmnimerah-700">Ruang kajian kader</p>
        <h1 className="mt-2 font-serif text-3xl font-bold text-hitam-900">Radar Narasi</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-hitam-600">
          Bandingkan pemberitaan dari sumber yang kamu pilih. Hasilnya merupakan indikasi pola otomatis, bukan vonis atau penegasan kebenaran berita. Verifikasi manual tetap diperlukan.
        </p>
      </header>

      <section aria-label="Ringkasan Radar" className="grid grid-cols-2 gap-px border border-hitam-200 bg-hitam-200 sm:grid-cols-4">
        {[
          ["Total kajian", laporan.length.toString()],
          ["Selesai", jumlahSelesai.toString()],
          ["Diproses", jumlahProses.toString()],
          ["Batas sumber", `${jumlahUrl}/5`],
        ].map(([label, value]) => (
          <div key={label} className="bg-white px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-widest text-hitam-500">{label}</p>
            <p className="mt-1 font-serif text-2xl font-bold text-hitam-900">{value}</p>
          </div>
        ))}
      </section>

      {(error || message) && (
        <p role={error ? "alert" : "status"} className={`border-l-4 px-4 py-3 text-sm ${error ? "border-gmnimerah-600 bg-gmnimerah-50 text-gmnimerah-800" : "border-green-700 bg-green-50 text-green-900"}`}>
          {error || message}
        </p>
      )}

      {!databaseReady && (
        <section role="alert" className="border-l-4 border-gmnimerah-600 bg-gmnimerah-50 px-4 py-3 text-sm text-gmnimerah-900">
          <h2 className="font-semibold">Database Radar belum siap</h2>
          <p className="mt-1">Riwayat dan pengaturan Radar belum dapat dimuat. Pastikan database production aktif dan migration <code>20261129000000_radar_narasi</code> sudah diterapkan, lalu muat ulang halaman.</p>
        </section>
      )}

      <section className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
        <form onSubmit={buatAnalisis} className="space-y-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-hitam-900">Analisis baru</h2>
            <p className="mt-1 text-sm text-hitam-600">Satu permintaan memproses maksimal lima halaman HTML publik.</p>
          </div>
          <label className="block text-sm font-semibold text-hitam-800">
            Topik kajian
            <input required maxLength={160} value={topik} onChange={(event) => setTopik(event.target.value)} className="mt-1 min-h-11 w-full border border-hitam-300 bg-white px-3 text-hitam-900 outline-none focus:border-gmnimerah-600" placeholder="Contoh: kebijakan pangan nasional" />
          </label>
          <label className="block text-sm font-semibold text-hitam-800">
            URL sumber
            <textarea required rows={5} value={urlsText} onChange={(event) => setUrlsText(event.target.value)} className="mt-1 w-full border border-hitam-300 bg-white px-3 py-2 font-mono text-xs text-hitam-900 outline-none focus:border-gmnimerah-600" placeholder={"https://media.id/berita-1\nhttps://media.id/berita-2"} />
            <span className="mt-1 block font-normal text-hitam-500">{jumlahUrl}/5 URL · Satu URL per baris. Gunakan halaman web publik, bukan file unduhan.</span>
          </label>
          <button type="submit" disabled={busy || !hasKey || !encryptionReady || !databaseReady} className="min-h-11 border border-hitam-900 bg-hitam-900 px-5 font-semibold text-white transition-colors hover:bg-gmnimerah-700 disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? "Menganalisis sumber…" : "Mulai analisis"}
          </button>
          {!hasKey && databaseReady && <p className="text-sm text-gmnimerah-700">Atur API key AI sebelum memulai analisis.</p>}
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
                  <p className="mt-1 text-xs text-hitam-500">{tanggal(item.createdAt)} · {item._count.sumber} sumber · {item._count.pola} pola</p>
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
