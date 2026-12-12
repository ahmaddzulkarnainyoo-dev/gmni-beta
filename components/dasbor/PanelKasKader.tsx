"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  awalMingguKas,
  parseTanggalDateOnly,
  tanggalDateOnly,
  tanggalWib,
  totalNominalUntukRentang,
  type TarifKas,
  type StatusTampilanKas,
} from "@/lib/kas";

type StatusKasPembayaran = "MENUNGGU_VERIFIKASI" | "DISETUJUI" | "DITOLAK";
type MingguKader = {
  mingguMulai: string;
  nominal: number | null;
  status: StatusTampilanKas;
  tanggalLunas: string | null;
};
type PembayaranKader = {
  id: string;
  tanggalBayar: string;
  jumlahMinggu: number;
  totalNominal: number;
  metode: "TRANSFER" | "TUNAI";
  status: StatusKasPembayaran;
  catatan: string | null;
  alasanPenolakan: string | null;
  createdAt: string;
  bukti: { id: string; namaFile: string } | null;
  minggu: string[];
};
type DataKas = {
  tahun: number;
  konfigurasiKas: { bankNama: string; rekeningNomor: string; atasNama: string; qrisUrl: string | null } | null;
  minggu: MingguKader[];
  tarif: TarifKas[];
  pembayaran: PembayaranKader[];
};

async function ambilDataKas(tahun?: number): Promise<DataKas> {
  const query = tahun ? `?tahun=${tahun}` : "";
  const res = await fetch(`/api/kas${query}`, { cache: "no-store" });
  const body = (await res.json()) as DataKas & { error?: string; ok?: boolean };
  if (!res.ok || !body.ok) {
    throw new Error(body.error ?? "Ringkasan kas belum dapat dimuat.");
  }
  return body;
}

const LABEL_STATUS: Record<StatusTampilanKas, string> = {
  LUNAS: "Lunas",
  MENUNGGU_VERIFIKASI: "Menunggu verifikasi",
  BELUM_BAYAR: "Belum bayar",
  MENUNGGAK: "Menunggak",
};
const GAYA_STATUS: Record<StatusTampilanKas, string> = {
  LUNAS: "border-emerald-700 bg-emerald-100 text-emerald-900",
  MENUNGGU_VERIFIKASI: "border-amber-700 bg-amber-100 text-amber-950",
  BELUM_BAYAR: "border-hitam-300 bg-hitam-50 text-hitam-600",
  MENUNGGAK: "border-gmnimerah-700 bg-gmnimerah-100 text-gmnimerah-800",
};

function rupiah(nilai: number | null): string {
  if (nilai === null) return "Tarif belum diatur";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(nilai);
}

function labelTanggal(value: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00.000Z`));
}

export function PanelKasKader() {
  const router = useRouter();
  const [data, setData] = useState<DataKas | null>(null);
  const [memuat, setMemuat] = useState(true);
  const [mengirim, setMengirim] = useState(false);
  const [eror, setEror] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [mingguMulai, setMingguMulai] = useState(() =>
    tanggalDateOnly(awalMingguKas(new Date())),
  );
  const [jumlahMinggu, setJumlahMinggu] = useState("1");
  const [tanggalBayar, setTanggalBayar] = useState(() => tanggalWib(new Date()));
  const [catatan, setCatatan] = useState("");
  const [modeTampilan, setModeTampilan] = useState<"minggu" | "kalender">("minggu");
  const [tahunKalender, setTahunKalender] = useState(() => Number(tanggalWib(new Date()).slice(0, 4)));

  async function muatData() {
    setMemuat(true);
    try {
      const body = await ambilDataKas(tahunKalender);
      setEror(null);
      setData(body);
    } catch (error) {
      setEror(error instanceof Error ? error.message : "Data iuran belum dapat dimuat. Coba lagi.");
    } finally {
      setMemuat(false);
    }
  }

  // Data fetching is intentionally kicked off when the selected year changes.
  /* eslint-disable react-hooks/set-state-in-effect -- reset loading state before request */
  useEffect(() => {
    let dibatalkan = false;
    setMemuat(true);
    setEror(null);
    setData(null);
    void ambilDataKas(tahunKalender)
      .then((body) => {
        if (dibatalkan) return;
        setEror(null);
        setData(body);
      })
      .catch((error: unknown) => {
        if (!dibatalkan) {
          setEror(error instanceof Error ? error.message : "Ringkasan kas belum dapat dimuat.");
        }
      })
      .finally(() => {
        if (!dibatalkan) setMemuat(false);
      });
    return () => {
      dibatalkan = true;
    };
  }, [tahunKalender]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const pratinjau = (() => {
    const mulai = parseTanggalDateOnly(mingguMulai);
    const jumlah = Number(jumlahMinggu);
    if (!mulai || tanggalDateOnly(awalMingguKas(mulai)) !== mingguMulai) {
      return { total: null, pesan: "Pilih hari Senin sebagai awal minggu." };
    }
    if (!Number.isSafeInteger(jumlah) || jumlah < 1) {
      return { total: null, pesan: "Masukkan jumlah minggu yang valid." };
    }
    const akhir = new Date(mulai);
    akhir.setUTCDate(akhir.getUTCDate() + (jumlah - 1) * 7);
    if (!Number.isFinite(akhir.getTime()) || akhir.getUTCFullYear() > 9998) {
      return { total: null, pesan: "Rentang minggu berada di luar tanggal yang didukung." };
    }
    if (!data) return { total: null, pesan: memuat ? "Mengambil tarif iuran…" : "Data tarif belum tersedia." };
    const total = totalNominalUntukRentang(data.tarif, mulai, jumlah);
    if (total === null) {
      return {
        total: null,
        pesan: data.tarif.length === 0
          ? "Tarif iuran belum diatur bendahara. Pengajuan akan dibuka setelah tarif tersedia."
          : "Tarif belum tersedia untuk minggu yang dipilih atau total melebihi batas transaksi.",
      };
    }
    return { total, pesan: null };
  })();
  const mingguAktif = data?.minggu.find((item) => item.mingguMulai === tanggalDateOnly(awalMingguKas(new Date())));
  const mingguKalender = data?.minggu ?? [];
  const mingguHinggaKini = data?.minggu.filter(
    (item) => item.mingguMulai <= tanggalDateOnly(awalMingguKas(new Date())),
  ) ?? [];
  const ringkasanKas = {
    lunas: mingguHinggaKini.filter((item) => item.status === "LUNAS").length,
    menunggu: mingguHinggaKini.filter((item) => item.status === "MENUNGGU_VERIFIKASI").length,
    menunggak: mingguHinggaKini.filter((item) => item.status === "MENUNGGAK").length,
    nominalMenunggak: mingguHinggaKini
      .filter((item) => item.status === "MENUNGGAK")
      .reduce((total, item) => total + (item.nominal ?? 0), 0),
  };

  async function ajukan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formElement = e.currentTarget;
    setMengirim(true);
    setEror(null);
    setInfo(null);
    const form = new FormData(formElement);
    try {
      const res = await fetch("/api/kas", { method: "POST", body: form });
      const body = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !body.ok) {
        setEror(body.error ?? "Pengajuan pembayaran gagal.");
        return;
      }
      setInfo("Bukti pembayaran terkirim. Status minggu pilihan menunggu verifikasi bendahara.");
      setCatatan("");
      formElement.reset();
      setMingguMulai(tanggalDateOnly(awalMingguKas(new Date())));
      setJumlahMinggu("1");
      setTanggalBayar(tanggalWib(new Date()));
      await muatData();
      router.refresh();
    } catch {
      setEror("Tidak dapat menghubungi server untuk mengirim bukti.");
    } finally {
      setMengirim(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      <header className="relative overflow-hidden rounded-3xl border border-hitam-200 bg-white px-5 py-6 shadow-sm md:px-8 md:py-8">
        <div className="absolute inset-y-0 left-0 w-1.5 bg-gmnimerah-600" />
        <div className="pl-2">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-gmnimerah-700">Administrasi Kader · Iuran</p>
          <h1 className="mt-2 font-serif text-3xl font-extrabold tracking-tight text-hitam-900 md:text-4xl">Kas Kader</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-hitam-600 md:text-base">
            Pantau kewajiban mingguan dan kirim bukti pembayaran dalam beberapa langkah. Pembayaran tercatat lunas setelah diverifikasi bendahara.
          </p>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-hitam-600" aria-label="Langkah pembayaran">
            <span><b className="mr-2 text-gmnimerah-700">01</b>Pilih minggu</span>
            <span><b className="mr-2 text-gmnimerah-700">02</b>Transfer</span>
            <span><b className="mr-2 text-gmnimerah-700">03</b>Kirim bukti</span>
          </div>
        </div>
      </header>

      {eror && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gmnimerah-300 bg-gmnimerah-50 px-4 py-3 text-sm font-medium text-gmnimerah-800">
          <p>{eror}</p>
          <button type="button" onClick={() => void muatData()} disabled={memuat} className="min-h-11 rounded-xl border border-gmnimerah-700 px-4 font-semibold hover:bg-white disabled:opacity-50">
            {memuat ? "Memuat…" : "Coba lagi"}
          </button>
        </div>
      )}
      {info && <p role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">{info}</p>}

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Ringkasan iuran kader">
        <article className="rounded-2xl border border-hitam-200 bg-white p-4 shadow-sm sm:col-span-2 lg:col-span-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-hitam-500">Kewajiban minggu ini</p>
          <p className="mt-2 font-serif text-xl font-bold text-hitam-900">{mingguAktif ? labelTanggal(mingguAktif.mingguMulai) : memuat ? "Memuat…" : "Belum tersedia"}</p>
          <p className="mt-1 text-sm text-hitam-600">{mingguAktif ? rupiah(mingguAktif.nominal) : memuat ? "Mengambil status iuran…" : "Nominal belum tersedia"}</p>
          {mingguAktif && <span className={`mt-3 inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${GAYA_STATUS[mingguAktif.status]}`}>{LABEL_STATUS[mingguAktif.status]}</span>}
        </article>
        {[
          { label: "Minggu lunas", value: memuat ? "—" : ringkasanKas.lunas, note: "Tahun ini", color: "text-emerald-800" },
          { label: "Menunggu verifikasi", value: memuat ? "—" : ringkasanKas.menunggu, note: "Minggu diajukan", color: "text-amber-800" },
          { label: "Menunggak", value: memuat ? "—" : ringkasanKas.menunggak, note: memuat ? "Memuat ringkasan" : rupiah(ringkasanKas.nominalMenunggak), color: "text-gmnimerah-800" },
        ].map((item) => (
          <article key={item.label} className="rounded-2xl border border-hitam-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-hitam-500">{item.label}</p>
            <p className={`mt-2 font-serif text-2xl font-extrabold ${item.color}`}>{item.value}</p>
            <p className="mt-1 text-xs text-hitam-500">{item.note}</p>
          </article>
        ))}
      </section>

      {data?.konfigurasiKas && (
        <section className="grid gap-5 rounded-3xl border border-hitam-200 bg-white p-5 shadow-sm md:grid-cols-[1fr_auto] md:items-center md:p-6" aria-label="Rekening resmi pembayaran kas">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-gmnimerah-700">Pembayaran resmi</p>
            <h2 className="mt-1 font-serif text-xl font-bold text-hitam-900">Transfer ke rekening organisasi</h2>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-kertas-100 p-3"><dt className="text-xs text-hitam-500">Bank</dt><dd className="mt-1 font-semibold text-hitam-900">{data.konfigurasiKas.bankNama}</dd></div>
              <div className="rounded-xl bg-kertas-100 p-3"><dt className="text-xs text-hitam-500">Nomor rekening</dt><dd className="mt-1 break-all font-mono text-base font-bold tracking-wide text-hitam-900">{data.konfigurasiKas.rekeningNomor}</dd></div>
              <div className="rounded-xl bg-kertas-100 p-3 sm:col-span-2"><dt className="text-xs text-hitam-500">Atas nama</dt><dd className="mt-1 font-semibold text-hitam-900">{data.konfigurasiKas.atasNama}</dd></div>
            </dl>
            <p className="mt-3 text-xs text-hitam-500">Pastikan nama penerima sesuai sebelum mengirim uang.</p>
          </div>
          {data.konfigurasiKas.qrisUrl && <div className="mx-auto rounded-2xl border border-hitam-200 bg-white p-3"><img src={data.konfigurasiKas.qrisUrl} alt="QRIS resmi iuran kas" className="h-40 w-40 object-contain" /><p className="mt-2 text-center text-xs font-medium text-hitam-600">Pindai QRIS resmi</p></div>}
        </section>
      )}
      {data && !data.konfigurasiKas && (
        <div role="status" className="flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-4 text-sm leading-6 text-amber-950">
          <span aria-hidden="true" className="mt-0.5 font-bold">!</span>
          <p><strong className="block">Pembayaran belum dapat dilakukan</strong>Bendahara belum menyiapkan rekening/QRIS resmi. Jangan transfer ke rekening yang tidak tercantum di halaman ini.</p>
        </div>
      )}

      <section id="form-pengajuan-kas" className="scroll-mt-6 rounded-3xl border border-hitam-200 bg-white p-5 shadow-sm md:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hitam-100 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-gmnimerah-700">Pengajuan pembayaran</p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-hitam-900">Kirim bukti transfer</h2>
            <p className="mt-1 text-sm text-hitam-600">Pilih periode, periksa total, lalu unggah bukti pembayaran.</p>
          </div>
          <span className="rounded-full bg-kertas-100 px-3 py-1.5 text-xs font-medium text-hitam-600">JPEG, PNG, WebP · maks. 5 MB</span>
        </div>
        <form onSubmit={ajukan} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-hitam-800">Minggu pertama <span className="font-normal text-hitam-500">(Senin)</span></span>
            <input name="mingguMulai" type="date" required value={mingguMulai} onChange={(event) => setMingguMulai(event.target.value)} className="min-h-12 w-full rounded-xl border border-hitam-300 bg-white px-3 text-sm text-hitam-900 shadow-sm outline-none focus:border-gmnimerah-600 focus:ring-2 focus:ring-gmnimerah-100" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-hitam-800">Jumlah minggu</span>
            <input name="jumlahMinggu" type="number" min="1" step="1" required value={jumlahMinggu} onChange={(event) => setJumlahMinggu(event.target.value)} className="min-h-12 w-full rounded-xl border border-hitam-300 bg-white px-3 text-sm text-hitam-900 shadow-sm outline-none focus:border-gmnimerah-600 focus:ring-2 focus:ring-gmnimerah-100" />
            <span className="mt-1 block text-xs text-hitam-500">Bisa membayar lebih dari satu minggu sekaligus.</span>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-hitam-800">Tanggal pembayaran</span>
            <input name="tanggalBayar" type="date" required value={tanggalBayar} onChange={(event) => setTanggalBayar(event.target.value)} className="min-h-12 w-full rounded-xl border border-hitam-300 bg-white px-3 text-sm text-hitam-900 shadow-sm outline-none focus:border-gmnimerah-600 focus:ring-2 focus:ring-gmnimerah-100" />
          </label>
          <div className="rounded-2xl border border-gmnimerah-100 bg-gmnimerah-50/60 px-4 py-3" aria-live="polite">
            <span className="block text-xs font-semibold uppercase tracking-wide text-hitam-600">Total pengajuan</span>
            <span className="mt-1 block font-serif text-2xl font-extrabold text-hitam-900">{data ? rupiah(pratinjau.total) : memuat ? "Memuat total…" : "Total belum tersedia"}</span>
            {pratinjau.pesan && <span className="mt-1 block text-xs leading-5 text-hitam-600">{pratinjau.pesan}</span>}
          </div>
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block text-sm font-semibold text-hitam-800">Bukti transfer</span>
            <input name="bukti" type="file" accept="image/jpeg,image/png,image/webp" required className="min-h-12 w-full rounded-xl border border-dashed border-hitam-300 bg-kertas-50 px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-hitam-900 file:px-3 file:py-2 file:font-semibold file:text-white" />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block text-sm font-semibold text-hitam-800">Catatan <span className="font-normal text-hitam-500">(opsional)</span></span>
            <textarea name="catatan" maxLength={500} rows={2} value={catatan} onChange={(event) => setCatatan(event.target.value)} className="w-full rounded-xl border border-hitam-300 bg-white px-3 py-2 text-sm text-hitam-900 shadow-sm outline-none focus:border-gmnimerah-600 focus:ring-2 focus:ring-gmnimerah-100" />
          </label>
          <button type="submit" disabled={mengirim || memuat || pratinjau.total === null || !data?.konfigurasiKas} className="min-h-12 rounded-xl bg-gmnimerah-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-gmnimerah-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gmnimerah-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-hitam-300 sm:col-span-2">
            {mengirim ? "Mengirim bukti…" : "Kirim untuk verifikasi"}
          </button>
        </form>
      </section>

      <section className="rounded-3xl border border-hitam-200 bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-gmnimerah-700">Transparansi iuran</p><h2 className="mt-1 font-serif text-2xl font-bold text-hitam-900">Iuran saya</h2><p className="mt-1 text-sm text-hitam-600">Lihat status mingguan dan riwayat pembayaran.</p></div>
          <div className="inline-flex rounded-xl bg-kertas-100 p-1" role="tablist" aria-label="Tampilan iuran">
            <button type="button" role="tab" aria-selected={modeTampilan === "minggu"} onClick={() => setModeTampilan("minggu")} className={`min-h-10 rounded-lg px-4 text-sm font-semibold transition ${modeTampilan === "minggu" ? "bg-white text-hitam-900 shadow-sm" : "text-hitam-600 hover:text-hitam-900"}`}>Ringkasan</button>
            <button type="button" role="tab" aria-selected={modeTampilan === "kalender"} onClick={() => setModeTampilan("kalender")} className={`min-h-10 rounded-lg px-4 text-sm font-semibold transition ${modeTampilan === "kalender" ? "bg-white text-hitam-900 shadow-sm" : "text-hitam-600 hover:text-hitam-900"}`}>Kalender</button>
          </div>
        </div>
        {memuat && <p role="status" className="mt-4 text-sm text-hitam-500">Memuat status iuran…</p>}
        {modeTampilan === "kalender" ? (
          <div className="mt-5">
            <div className="flex items-center justify-between"><h3 className="font-semibold text-hitam-900">Kalender {tahunKalender}</h3><div className="flex gap-2"><button type="button" onClick={() => setTahunKalender((value) => value - 1)} className="min-h-10 min-w-10 rounded-xl border border-hitam-200 text-hitam-700 hover:bg-kertas-100" aria-label="Tahun sebelumnya">←</button><button type="button" onClick={() => setTahunKalender((value) => value + 1)} className="min-h-10 min-w-10 rounded-xl border border-hitam-200 text-hitam-700 hover:bg-kertas-100" aria-label="Tahun berikutnya">→</button></div></div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{mingguKalender.map((baris) => <button key={baris.mingguMulai} type="button" onClick={() => { setMingguMulai(baris.mingguMulai); setModeTampilan("minggu"); }} className="flex min-h-16 items-center justify-between gap-3 rounded-xl border border-hitam-200 p-3 text-left transition hover:border-gmnimerah-300 hover:bg-kertas-50"><span><span className="block font-semibold text-hitam-900">{labelTanggal(baris.mingguMulai)}</span><span className="mt-0.5 block text-xs text-hitam-500">{rupiah(baris.nominal)}</span></span><span className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${GAYA_STATUS[baris.status]}`}>{LABEL_STATUS[baris.status]}</span></button>)}</div>
          </div>
        ) : (
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <article className="rounded-2xl bg-emerald-50 p-4"><p className="text-xs font-semibold text-emerald-800">Lunas</p><p className="mt-1 font-serif text-2xl font-bold text-emerald-900">{ringkasanKas.lunas}</p><p className="text-xs text-emerald-800">minggu sampai sekarang</p></article>
            <article className="rounded-2xl bg-amber-50 p-4"><p className="text-xs font-semibold text-amber-900">Menunggu verifikasi</p><p className="mt-1 font-serif text-2xl font-bold text-amber-950">{ringkasanKas.menunggu}</p><p className="text-xs text-amber-900">minggu diajukan</p></article>
            <article className="rounded-2xl bg-gmnimerah-50 p-4"><p className="text-xs font-semibold text-gmnimerah-800">Menunggak</p><p className="mt-1 font-serif text-2xl font-bold text-gmnimerah-900">{ringkasanKas.menunggak}</p><p className="text-xs text-gmnimerah-800">{rupiah(ringkasanKas.nominalMenunggak)} total</p></article>
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-hitam-200 bg-white p-5 shadow-sm md:p-6">
        <div className="flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-gmnimerah-700">Aktivitas</p><h2 className="mt-1 font-serif text-2xl font-bold text-hitam-900">Riwayat pengajuan</h2></div><span className="text-xs text-hitam-500">{data?.pembayaran.length ?? 0} pengajuan</span></div>
        {data?.pembayaran.length ? <ul className="mt-4 divide-y divide-hitam-100">{data.pembayaran.map((item) => (
          <li key={item.id} className="py-4 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><p className="font-semibold text-hitam-900">{item.jumlahMinggu} minggu · {rupiah(item.totalNominal)}</p><p className="mt-1 text-sm text-hitam-600">Dibayar {labelTanggal(item.tanggalBayar)} · {item.minggu.map(labelTanggal).join(", ")}</p>{item.catatan && <p className="mt-1 text-sm text-hitam-500">{item.catatan}</p>}
                {item.alasanPenolakan && <div className="mt-3 rounded-xl border border-gmnimerah-200 bg-gmnimerah-50 px-3 py-3 text-sm text-gmnimerah-900"><p><strong>Perlu perbaikan:</strong> {item.alasanPenolakan}</p>{item.status === "DITOLAK" && item.minggu[0] && <button type="button" onClick={() => { setMingguMulai(item.minggu[0]); setJumlahMinggu("1"); document.getElementById("form-pengajuan-kas")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className="mt-2 font-semibold text-gmnimerah-800 underline underline-offset-2">Ajukan ulang minggu pertama</button>}</div>}
              </div>
              <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${item.status === "DISETUJUI" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : item.status === "DITOLAK" ? "border-gmnimerah-200 bg-gmnimerah-50 text-gmnimerah-800" : "border-amber-200 bg-amber-50 text-amber-900"}`}>{item.status === "DISETUJUI" ? "Lunas" : item.status === "DITOLAK" ? "Ditolak" : "Menunggu verifikasi"}</span>
            </div>
            {item.bukti && <a href={`/api/kas/${item.id}/bukti`} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-10 items-center font-semibold text-gmnimerah-700 underline underline-offset-2">Lihat bukti pembayaran</a>}
          </li>
        ))}</ul> : <p className="mt-4 rounded-2xl bg-kertas-50 px-4 py-5 text-sm text-hitam-600">Belum ada pengajuan. Setelah transfer, bukti dan status verifikasi akan muncul di sini.</p>}
      </section>
    </div>
  );
}
