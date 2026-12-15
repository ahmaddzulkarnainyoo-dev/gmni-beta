"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { pesanRadar } from "@/lib/radar-errors";

type Sumber = {
  id: string;
  url: string;
  judul: string | null;
  ringkasan: string | null;
  tanggal: string | null;
  status: string;
  errorCode: string | null;
  fileName?: string | null;
};
type Pola = {
  id: string;
  jenis: string;
  judul: string;
  deskripsi: string;
  sumberIds: string[];
};
type CatatanBahasa = {
  id: string;
  sumberId: string;
  jenis: string;
  judul: string;
  kutipan: string;
  analisis: string;
  pembacaanAlternatif: string;
  saranVerifikasi: string;
};
type Pesan = { id: string; role: string; pesan: string; createdAt: string };
type Laporan = {
  id: string;
  topik: string;
  mode: string;
  status: string;
  ringkasanAi: string | null;
  kajianSiapPakai: string | null;
  errorCode: string | null;
  createdAt: string;
  sumber: Sumber[];
  pola: Pola[];
  catatanBahasa: CatatanBahasa[];
  chatSesi: Pesan[];
};

const COMPARISON_VIEWS = ["Ringkasan", "Peta", "Pola", "Linimasa", "Sumber", "Kajian"];
const LANGUAGE_VIEWS = ["Ringkasan", "Bedah bahasa", "Langkah verifikasi", "Sumber"];
const LABEL_CATATAN: Record<string, string> = {
  DIKSI_EVALUATIF: "Diksi evaluatif",
  TARIKAN_EMOSIONAL: "Tarikan emosional",
  POLARISASI: "Polarisasi",
  KLAIM_TANPA_ATRIBUSI: "Klaim tanpa atribusi jelas",
  AKTOR_TERSAMARKAN: "Aktor tersamarkan",
  JUDUL_TAK_SEJALAN: "Judul dan isi tak sejalan",
  DILEMA_PALSU: "Dilema palsu",
  REPETISI_PERSUASIF: "Repetisi persuasif",
};
type View = string;

function formatTanggal(nilai: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(nilai));
}

export function RadarDetail({ laporan }: { laporan: Laporan }) {
  const router = useRouter();
  const isBedahBahasa = laporan.mode === "BEDAH_BAHASA";
  const views = isBedahBahasa ? LANGUAGE_VIEWS : COMPARISON_VIEWS;
  const [view, setView] = useState<View>("Ringkasan");
  const [messages, setMessages] = useState<Pesan[]>(laporan.chatSesi);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function kirimPesan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (!text || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/radar/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: laporan.id, message: text }),
      });
      const data = await response.json() as { answer?: string; error?: string };
      if (!response.ok || !data.answer) throw new Error(data.error ?? "Pesan gagal dikirim.");
      const createdAt = new Date().toISOString();
      setMessages((current) => [
        ...current,
        { id: `user-${createdAt}`, role: "USER", pesan: text, createdAt },
        { id: `assistant-${createdAt}`, role: "ASSISTANT", pesan: data.answer!, createdAt },
      ].slice(-40));
      setQuestion("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Pesan gagal dikirim.");
    } finally {
      setBusy(false);
    }
  }

  async function salin(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Clipboard tidak tersedia di browser ini.");
    }
  }

  async function hapusLaporan() {
    if (!window.confirm("Hapus laporan dan seluruh riwayat chat ini?")) return;
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(`/api/radar/${laporan.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Laporan gagal dihapus.");
      router.push("/dasbor/radar");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Laporan gagal dihapus.");
      setDeleting(false);
    }
  }

  const idSumber = new Map(laporan.sumber.map((source) => [source.id, source]));
  const sumberBerhasil = laporan.sumber.filter((source) => source.status === "BERHASIL");
  const sumberGagal = laporan.sumber.length - sumberBerhasil.length;
  const langkahVerifikasi = (laporan.kajianSiapPakai ?? "")
    .split("\n")
    .map((item) => item.replace(/^\s*[-*]\s*/, "").trim())
    .filter(Boolean);

  function teksLaporan() {
    return [
      `${isBedahBahasa ? "Bedah Bahasa & Framing" : "Radar Narasi"}: ${laporan.topik}`,
      `Dibuat: ${formatTanggal(laporan.createdAt)}`,
      "",
      "Ringkasan",
      laporan.ringkasanAi ?? "Belum tersedia.",
      "",
      ...(isBedahBahasa
        ? [
            "Catatan bahasa",
            ...laporan.catatanBahasa.flatMap((note) => [
              `- ${LABEL_CATATAN[note.jenis] ?? note.jenis}: “${note.kutipan}”`,
              `  Pembacaan: ${note.analisis}`,
              `  Kemungkinan lain: ${note.pembacaanAlternatif}`,
              `  Verifikasi: ${note.saranVerifikasi}`,
            ]),
            "",
            "Langkah verifikasi lanjutan",
            ...langkahVerifikasi.map((item) => `- ${item}`),
          ]
        : [
            "Pola terindikasi",
            ...laporan.pola.map((pattern) => `- ${pattern.judul}: ${pattern.deskripsi}`),
          ]),
      "",
      "Catatan: temuan bahasa bukan bukti niat atau vonis propaganda. Verifikasi tetap diperlukan.",
    ].join("\n");
  }

  async function salinLaporan() {
    const teks = teksLaporan();
    await salin(teks);
  }

  function unduhLaporan() {
    const isi = `# ${isBedahBahasa ? "Bedah Bahasa & Framing" : "Radar Narasi"}: ${laporan.topik}\n\n${teksLaporan()}\n\n## Sumber\n${laporan.sumber.map((source) => `- [${source.judul || source.url}](${source.url}) — ${source.status}${source.fileName ? ` — Isi dari unggahan pengguna: ${source.fileName} (belum diverifikasi cocok dengan URL)` : ""}`).join("\n")}`;
    const blob = new Blob([isi], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `radar-narasi-${laporan.id.slice(0, 8)}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-7 pb-12">
      <header className="border-b-2 border-hitam-900 pb-5">
        <Link href="/dasbor/radar" className="font-mono text-[11px] uppercase tracking-widest text-gmnimerah-700 underline underline-offset-4">Kembali ke Radar</Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-gmnimerah-700">
              {isBedahBahasa ? "Bedah Bahasa & Framing" : "Bandingkan Sumber"} · {formatTanggal(laporan.createdAt)}
            </p>
            <h1 className="mt-2 max-w-3xl font-serif text-3xl font-bold leading-tight text-hitam-900 sm:text-4xl">{laporan.topik}</h1>
            <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={salinLaporan} className="min-h-10 border border-hitam-900 px-3 text-sm font-semibold text-hitam-900 hover:bg-kertas-100">{copied ? "Tersalin" : "Salin laporan"}</button><button type="button" onClick={unduhLaporan} className="min-h-10 border border-hitam-300 px-3 text-sm font-semibold text-hitam-800 hover:border-hitam-900 hover:bg-kertas-100">Unduh Markdown</button></div>
          </div>
          <button type="button" disabled={deleting} onClick={hapusLaporan} className="min-h-10 border border-gmnimerah-600 px-3 text-sm font-semibold text-gmnimerah-700 hover:bg-gmnimerah-50 disabled:opacity-50">{deleting ? "Menghapus…" : "Hapus laporan"}</button>
        </div>
      </header>

      {error && <p role="alert" className="border-l-4 border-gmnimerah-600 bg-gmnimerah-50 px-4 py-3 text-sm text-gmnimerah-800">{error}</p>}
      {laporan.status === "GAGAL" && <p role="alert" className="border-l-4 border-gmnimerah-600 bg-gmnimerah-50 px-4 py-3 text-sm text-gmnimerah-800">{pesanRadar(laporan.errorCode)} Kembali ke Radar untuk mengirim analisis baru setelah memeriksa sumber dan pengaturan AI.</p>}
      {laporan.status === "PROSES" && <p role="status" className="border-l-4 border-hitam-400 bg-kertas-100 px-4 py-3 text-sm text-hitam-700">Analisis masih diproses. Muat ulang halaman beberapa saat lagi.</p>}

      <section aria-label="Ringkasan hasil" className={`grid grid-cols-2 gap-px border border-hitam-200 bg-hitam-200 ${isBedahBahasa ? "sm:grid-cols-3" : "sm:grid-cols-4"}`}>
        {(isBedahBahasa
          ? [
              ["Artikel dibaca", `${sumberBerhasil.length}/${laporan.sumber.length}`],
              ["Catatan berbasis kutipan", laporan.catatanBahasa.length.toString()],
              ["Langkah verifikasi", langkahVerifikasi.length.toString()],
            ]
          : [
              ["Sumber berhasil", `${sumberBerhasil.length}/${laporan.sumber.length}`],
              ["Sumber gagal", sumberGagal.toString()],
              ["Pola ditemukan", laporan.pola.length.toString()],
              ["Sumber dibandingkan", laporan.sumber.length.toString()],
            ]).map(([label, value]) => (
          <div key={label} className="bg-white px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-widest text-hitam-500">{label}</p>
            <p className="mt-1 font-serif text-2xl font-bold text-hitam-900">{value}</p>
          </div>
        ))}
      </section>

      <div role="tablist" aria-label="Tampilan hasil analisis" className="flex flex-wrap border-b border-hitam-300">
        {views.map((item) => (
          <button key={item} type="button" role="tab" aria-selected={view === item} onClick={() => setView(item)} className={`min-h-11 border-b-2 px-3 text-sm font-semibold ${view === item ? "border-gmnimerah-600 text-gmnimerah-800" : "border-transparent text-hitam-600 hover:text-hitam-900"}`}>{item}{item === "Pola" && ` (${laporan.pola.length})`}{item === "Bedah bahasa" && ` (${laporan.catatanBahasa.length})`}{item === "Sumber" && ` (${laporan.sumber.length})`}</button>
        ))}
      </div>

      <section className="min-h-40">
        {view === "Ringkasan" && (
          <div className="max-w-3xl">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-gmnimerah-700">Hasil pembacaan</p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-hitam-900">{isBedahBahasa ? "Apa yang tampak dalam teks?" : "Ringkasan perbandingan"}</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-hitam-800">{laporan.ringkasanAi || "Ringkasan belum tersedia."}</p>
            <p className="mt-5 border-l-4 border-gmnimerah-600 bg-kertas-100 px-4 py-3 text-sm leading-6 text-hitam-700">
              {isBedahBahasa
                ? "Catatan bahasa menunjukkan cara teks dapat membingkai isu, bukan bukti niat penulis atau vonis bahwa artikel maupun media adalah propaganda. Baca kutipan dan pembacaan alternatif sebelum menarik kesimpulan."
                : "Hasil ini menunjukkan perbedaan penekanan pada artikel yang dianalisis, bukan penegasan kebenaran berita atau vonis terhadap media. Verifikasi manual tetap diperlukan."}
            </p>
          </div>
        )}

        {view === "Peta" && (
          <div className="space-y-5">
            <div className="max-w-3xl">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-gmnimerah-700">Peta narasi</p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-hitam-900">Bagaimana sumber bertemu dalam pola</h2>
              <p className="mt-2 text-sm leading-6 text-hitam-600">Lebar bar menunjukkan jumlah sumber yang terhubung ke pola. Ini peta eksplorasi, bukan skor kebenaran atau bukti koordinasi.</p>
            </div>
            {laporan.pola.length === 0 ? <p className="border border-hitam-200 bg-white p-5 text-sm text-hitam-600">Belum ada pola yang dapat dipetakan.</p> : (
              <div className="grid gap-3 md:grid-cols-2" aria-label="Peta cakupan pola narasi">
                {laporan.pola.map((pattern) => {
                  const coverage = pattern.sumberIds.length;
                  const width = Math.max(10, Math.round((coverage / Math.max(1, sumberBerhasil.length)) * 100));
                  return <article key={pattern.id} className="border border-hitam-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><h3 className="font-serif text-lg font-bold text-hitam-900">{pattern.judul}</h3><span className="shrink-0 rounded-full bg-kertas-100 px-2 py-1 font-mono text-[9px] uppercase tracking-wide text-hitam-600">{coverage}/{sumberBerhasil.length} sumber</span></div><p className="mt-2 text-sm leading-6 text-hitam-700">{pattern.deskripsi}</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-hitam-100" role="img" aria-label={`${coverage} dari ${sumberBerhasil.length} sumber terhubung`}><div className="h-full rounded-full bg-gmnimerah-600" style={{ width: `${Math.min(100, width)}%` }} /></div><div className="mt-3 flex flex-wrap gap-2">{pattern.sumberIds.map((sourceId) => { const source = idSumber.get(sourceId); return source ? <a key={sourceId} href={source.url} target="_blank" rel="noreferrer" className="max-w-full truncate rounded-full border border-hitam-200 px-2 py-1 text-[11px] text-gmnimerah-700 underline-offset-2 hover:underline">{source.judul || source.url}</a> : null; })}</div></article>;
                })}
              </div>
            )}
          </div>
        )}

        {view === "Bedah bahasa" && (
          <div className="space-y-5">
            <div className="max-w-3xl">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-gmnimerah-700">Anotasi berbasis teks</p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-hitam-900">Kutipan, konteks, pembacaan</h2>
              <p className="mt-2 text-sm leading-6 text-hitam-600">Setiap catatan ditautkan ke frasa yang ditemukan pada artikel. Perhatikan juga kemungkinan pembacaan lain.</p>
            </div>
            {laporan.catatanBahasa.length === 0 ? (
              <p className="border border-hitam-200 bg-white p-5 text-sm leading-6 text-hitam-600">Tidak ada catatan bahasa yang dapat ditampilkan untuk artikel ini. Itu bukan bukti bahwa artikelnya netral; bisa jadi teks tidak cukup mendukung temuan yang bisa dikutip.</p>
            ) : laporan.catatanBahasa.map((note, index) => {
              const source = idSumber.get(note.sumberId);
              return (
                <article key={note.id} className="grid gap-4 border border-hitam-200 bg-white p-4 shadow-sm sm:grid-cols-[3.5rem_minmax(0,1fr)] sm:p-5">
                  <p className="font-mono text-xs tracking-wide text-gmnimerah-700">0{index + 1}</p>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-lg font-bold text-hitam-900">{note.judul}</h3>
                      <span className="border border-hitam-200 px-2 py-1 font-mono text-[9px] uppercase tracking-wide text-hitam-600">{LABEL_CATATAN[note.jenis] ?? note.jenis.replaceAll("_", " ")}</span>
                    </div>
                    <blockquote className="mt-4 border-l-2 border-gmnimerah-600 bg-kertas-100 px-4 py-3 font-serif text-lg leading-7 text-hitam-900">
                      “{note.kutipan}”
                    </blockquote>
                    {source && <a href={source.url} target="_blank" rel="noreferrer" className="mt-2 inline-block break-all text-xs text-gmnimerah-700 underline underline-offset-2">{source.judul || source.url} ↗</a>}
                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      <section>
                        <h4 className="font-mono text-[10px] uppercase tracking-widest text-hitam-500">Pembacaan</h4>
                        <p className="mt-1 text-sm leading-6 text-hitam-800">{note.analisis}</p>
                      </section>
                      <section className="border-l-2 border-hitam-200 pl-3">
                        <h4 className="font-mono text-[10px] uppercase tracking-widest text-hitam-500">Kemungkinan pembacaan lain</h4>
                        <p className="mt-1 text-sm leading-6 text-hitam-700">{note.pembacaanAlternatif}</p>
                      </section>
                    </div>
                    <section className="mt-4 border-t border-hitam-200 pt-3">
                      <h4 className="font-mono text-[10px] uppercase tracking-widest text-gmnimerah-700">Yang bisa diverifikasi</h4>
                      <p className="mt-1 text-sm leading-6 text-hitam-800">{note.saranVerifikasi}</p>
                    </section>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {view === "Pola" && (
          <div className="space-y-4">
            <div>
              <h2 className="font-serif text-xl font-bold text-hitam-900">Pola yang terindikasi</h2>
              <p className="mt-1 text-sm text-hitam-600">Baca setiap pola bersama ringkasan sumbernya. Urutan ini bukan peringkat keyakinan.</p>
            </div>
            {laporan.pola.length === 0 ? <p className="text-sm text-hitam-600">Belum ada pola yang dapat disimpulkan.</p> : laporan.pola.map((pattern) => (
              <article key={pattern.id} className="border border-hitam-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h3 className="font-semibold text-hitam-900">{pattern.judul}</h3>
                  <span className="font-mono text-[10px] uppercase tracking-wide text-hitam-500">{pattern.jenis.replaceAll("_", " ")}</span>
                </div>
                <p className="mt-2 text-sm leading-6 text-hitam-700">{pattern.deskripsi}</p>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                  {pattern.sumberIds.map((sourceId) => {
                    const source = idSumber.get(sourceId);
                    return source ? <a key={sourceId} href={source.url} target="_blank" rel="noreferrer" className="text-gmnimerah-700 underline underline-offset-2">{source.judul || source.url}</a> : null;
                  })}
                </div>
              </article>
            ))}
          </div>
        )}

        {view === "Linimasa" && (
          <div>
            <h2 className="font-serif text-xl font-bold text-hitam-900">Linimasa sumber</h2>
            <ol className="mt-4 border-l border-hitam-300 pl-5">
              {sumberBerhasil.filter((source) => source.tanggal).sort((a, b) => new Date(a.tanggal!).getTime() - new Date(b.tanggal!).getTime()).map((source) => (
                <li key={source.id} className="relative border-b border-hitam-200 py-3 before:absolute before:-left-[1.57rem] before:top-5 before:h-2 before:w-2 before:bg-gmnimerah-600">
                  <time className="font-mono text-xs text-hitam-500">{formatTanggal(source.tanggal!)}</time>
                  <p className="mt-1 text-sm font-semibold text-hitam-900">{source.judul || source.url}</p>
                </li>
              ))}
            </ol>
            {!sumberBerhasil.some((source) => source.tanggal) && <p className="mt-3 text-sm text-hitam-600">Tanggal terbit tidak tersedia dari sumber yang berhasil diambil.</p>}
          </div>
        )}

        {view === "Langkah verifikasi" && (
          <div className="max-w-3xl">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-gmnimerah-700">Lanjutkan pembacaan</p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-hitam-900">Jangan berhenti di kesan pertama</h2>
            <p className="mt-2 text-sm leading-6 text-hitam-600">Gunakan pertanyaan berikut untuk mengecek konteks dan kekuatan klaim dalam artikel.</p>
            {langkahVerifikasi.length === 0 ? (
              <p className="mt-4 text-sm text-hitam-600">Belum ada saran verifikasi untuk laporan ini.</p>
            ) : (
              <ol className="mt-5 space-y-3">
                {langkahVerifikasi.map((item, index) => (
                  <li key={`${index}-${item}`} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3 border-b border-hitam-200 pb-3">
                    <span className="font-mono text-sm text-gmnimerah-700">{String(index + 1).padStart(2, "0")}</span>
                    <span className="text-sm leading-6 text-hitam-800">{item}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        {view === "Sumber" && (
          <div>
            <h2 className="font-serif text-xl font-bold text-hitam-900">Sumber ({laporan.sumber.length})</h2>
            <ul className="mt-3 divide-y divide-hitam-200">
              {laporan.sumber.map((source) => (
                <li key={source.id} className="py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <a href={source.url} target="_blank" rel="noreferrer" className="max-w-full break-all font-semibold text-hitam-900 underline decoration-hitam-300 underline-offset-4">{source.judul || source.url}</a>
                    <span className={`font-mono text-[10px] uppercase ${source.status === "BERHASIL" ? "text-green-800" : "text-gmnimerah-700"}`}>{source.status}</span>
                  </div>
                  {source.tanggal && <p className="mt-1 text-xs text-hitam-500">{formatTanggal(source.tanggal)}</p>}
                  {source.fileName && <p className="mt-2 border-l-2 border-[#c49a55] bg-kertas-100 px-3 py-2 text-xs leading-5 text-hitam-700">Isi artikel diambil dari file unggahan: <strong>{source.fileName}</strong>. Kesesuaian isi file dengan artikel pada URL belum diverifikasi.</p>}
                  {source.ringkasan && <p className="mt-2 max-w-3xl text-sm leading-6 text-hitam-700">{source.ringkasan}</p>}
                  {source.status !== "BERHASIL" && <p className="mt-2 text-sm text-gmnimerah-700">{pesanRadar(source.errorCode)}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}

        {view === "Kajian" && (
          <div className="max-w-3xl">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-serif text-xl font-bold text-hitam-900">Bahan kajian</h2>
              <button type="button" onClick={() => salin(laporan.kajianSiapPakai ?? "")} disabled={!laporan.kajianSiapPakai} className="min-h-10 border border-hitam-900 px-3 text-sm font-semibold text-hitam-900 hover:bg-kertas-100 disabled:opacity-50">{copied ? "Tersalin" : "Salin teks"}</button>
            </div>
            <p className="mt-3 whitespace-pre-wrap border-l-2 border-hitam-300 pl-4 text-sm leading-7 text-hitam-800">{laporan.kajianSiapPakai || "Bahan kajian belum tersedia."}</p>
          </div>
        )}
      </section>

      {laporan.status === "SELESAI" && (
        <section className="border-t-2 border-hitam-900 pt-5">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-gmnimerah-700">Diskusi kontekstual</p>
            <h2 className="mt-1 font-serif text-xl font-bold text-hitam-900">Tanya hasil analisis</h2>
          </div>
          <div role="log" aria-live="polite" className="mt-4 max-h-[28rem] space-y-4 overflow-y-auto border-y border-hitam-200 py-4">
            {messages.length === 0 && <p className="text-sm text-hitam-500">Belum ada pesan. Mulai dengan pertanyaan tentang sumber atau pola yang ditemukan.</p>}
            {messages.map((item) => (
              <article key={item.id} className={`max-w-3xl ${item.role === "USER" ? "ml-auto border-r-2 border-gmnimerah-600 pr-3 text-right" : "border-l-2 border-hitam-400 pl-3"}`}>
                <p className="font-mono text-[10px] uppercase tracking-wide text-hitam-500">{item.role === "USER" ? "Kader" : "Asisten AI"}</p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-hitam-800">{item.pesan}</p>
              </article>
            ))}
          </div>
          <form onSubmit={kirimPesan} className="mt-4 flex flex-col gap-2 sm:flex-row">
            <label className="sr-only" htmlFor="radar-question">Pertanyaan lanjutan</label>
            <textarea id="radar-question" rows={2} maxLength={1200} required value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Tanyakan lebih dalam tentang sumber atau pola…" className="min-h-11 min-w-0 flex-1 border border-hitam-300 bg-white px-3 py-2 text-sm text-hitam-900 outline-none focus:border-gmnimerah-600" />
            <button type="submit" disabled={busy || !question.trim()} className="min-h-11 border border-hitam-900 bg-hitam-900 px-4 text-sm font-semibold text-white hover:bg-gmnimerah-700 disabled:opacity-50">{busy ? "Menjawab…" : "Kirim"}</button>
          </form>
          {busy && <p role="status" className="mt-2 text-xs text-hitam-500">AI sedang menyiapkan jawaban…</p>}
          <p className="mt-2 text-xs text-hitam-500">Percakapan menggunakan API key milikmu dan dibatasi 40 pesan per laporan.</p>
        </section>
      )}
    </div>
  );
}
