"use client";

import { useState } from "react";
import Link from "next/link";
import { normalisasiRegistrasi, validasiRegistrasi, type DataRegistrasi } from "@/lib/registrasi";

const LABEL = "mb-1 block font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-600";
const INPUT = "w-full rounded-sm border-2 border-hitam-300 bg-white px-3 py-2.5 font-sans text-base text-hitam-900 outline-none transition-colors placeholder:text-hitam-400 focus:border-gmnimerah-500 focus:ring-2 focus:ring-gmnimerah-100";

type HasilRegistrasi = { ok?: boolean; error?: string; reference?: string };

export function FormRegistrasiKader({ token, pengundang, tokenTidakSah = false }: { token?: string; pengundang?: string; tokenTidakSah?: boolean }) {
  const [data, setData] = useState<DataRegistrasi>({ namaLengkap: "", nim: "", username: "", email: "", password: "", cabangDpc: "", komisariat: "" });
  const [konfirmasi, setKonfirmasi] = useState("");
  const [tampilkanSandi, setTampilkanSandi] = useState(false);
  const [memuat, setMemuat] = useState(false);
  const [eror, setEror] = useState<{ pesan: string; reference?: string } | null>(null);
  const [sukses, setSukses] = useState(false);
  const diundang = Boolean(token && pengundang);
  const ubah = (bidang: keyof DataRegistrasi, nilai: string) => setData((sebelumnya) => ({ ...sebelumnya, [bidang]: nilai }));

  async function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nilai = normalisasiRegistrasi(data);
    const erorValidasi = validasiRegistrasi(nilai);
    if (erorValidasi) return setEror({ pesan: erorValidasi });
    if (nilai.password !== konfirmasi) return setEror({ pesan: "Konfirmasi sandi belum sama dengan sandi." });
    setMemuat(true);
    setEror(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...nilai, ...(token ? { token } : {}) }),
      });
      const hasil = (await res.json()) as HasilRegistrasi;
      if (!res.ok || !hasil.ok) {
        setEror({ pesan: hasil.error ?? "Pendaftaran belum berhasil. Periksa koneksi lalu coba lagi.", reference: hasil.reference });
        setMemuat(false);
        return;
      }
      setSukses(true);
    } catch {
      setEror({ pesan: "Koneksi terputus sebelum jawaban server diterima. Isianmu masih tersimpan di halaman ini; coba kirim lagi. Jika ternyata akun sudah tercatat, gunakan menu Masuk." });
      setMemuat(false);
    }
  }

  if (sukses) return <section aria-live="polite" className="space-y-4">
    <div className="grid h-12 w-12 place-items-center rounded-full bg-green-100 text-2xl font-bold text-green-800" aria-hidden="true">✓</div>
    <h1 className="font-serif text-2xl font-extrabold text-hitam-900">{diundang ? "Akun berhasil dibuat" : "Pendaftaran berhasil dikirim"}</h1>
    <p className="border-l-4 border-green-700 bg-green-50 px-4 py-3 text-sm leading-relaxed text-hitam-700">
      {diundang ? "Akun kader sudah aktif. Kamu bisa masuk dan mulai berkontribusi." : "Akunmu menunggu pemeriksaan Admin Redaksi. Setelah disetujui, kamu dapat masuk menggunakan NIM dan sandi."}
    </p>
    <Link href="/login" className="block w-full rounded-sm bg-gmnimerah-500 px-5 py-3 text-center font-sans text-sm font-bold uppercase tracking-wide text-white transition-colors hover:bg-gmnimerah-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hitam-900">{diundang ? "Masuk sekarang" : "Kembali ke halaman masuk"}</Link>
  </section>;

  return <form onSubmit={kirim} aria-busy={memuat} className="space-y-5">
    <header>
      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-gmnimerah-600">Buat akun kader</p>
      <h1 className="mt-1 font-serif text-2xl font-extrabold text-hitam-900">Registrasi Kader</h1>
      <p className="mt-2 text-sm leading-relaxed text-hitam-600">{diundang ? <>Diundang oleh <strong className="text-hitam-900">{pengundang}</strong>. Akun aktif setelah pendaftaran.</> : "Daftar untuk bergabung. Admin Redaksi akan memeriksa data sebelum akun dapat digunakan."}</p>
    </header>

    <section aria-label="Tahapan pendaftaran" className="grid grid-cols-3 gap-2 border-y border-hitam-200 py-3 text-center text-[11px] leading-tight text-hitam-600">
      <p><span className="mx-auto mb-1 grid h-6 w-6 place-items-center rounded-full bg-gmnimerah-500 font-bold text-white">1</span>Isi data kader</p>
      <p><span className="mx-auto mb-1 grid h-6 w-6 place-items-center rounded-full bg-kertas-200 font-bold text-hitam-800">2</span>Kirim pendaftaran</p>
      <p><span className="mx-auto mb-1 grid h-6 w-6 place-items-center rounded-full bg-kertas-200 font-bold text-hitam-800">3</span>{diundang ? "Mulai berkontribusi" : "Tunggu pemeriksaan"}</p>
    </section>

    <p className="text-xs leading-relaxed text-hitam-600">Siapkan NIM, email aktif, nama DPC, dan komisariat. Nama, NIM, email, DPC, dan komisariat dipakai untuk verifikasi internal.</p>
    {tokenTidakSah && <p role="status" className="border border-hitam-300 bg-kertas-100 px-3 py-2 text-xs leading-relaxed text-hitam-700">Tautan undangan ini sudah tidak berlaku. Kamu tetap bisa mendaftar lewat jalur umum.</p>}
    {eror && <div role="alert" className="border-2 border-gmnimerah-500 bg-gmnimerah-50 px-3 py-3 text-sm leading-relaxed text-gmnimerah-800">
      <p className="font-semibold">{eror.pesan}</p>
      {eror.reference && <p className="mt-2 text-xs">Kode bantuan: <code className="select-all font-mono">{eror.reference}</code>. Sertakan kode ini jika menghubungi Admin Redaksi.</p>}
    </div>}

    <div className="space-y-4">
      <label className="block"><span className={LABEL}>Nama lengkap</span><input type="text" autoComplete="name" required minLength={3} maxLength={100} value={data.namaLengkap} onChange={(e) => ubah("namaLengkap", e.target.value)} className={INPUT} placeholder="Sesuai identitas kader" /></label>
      <label className="block"><span className={LABEL}>NIM</span><input type="text" autoComplete="off" required minLength={5} maxLength={20} pattern="[A-Za-z0-9]{5,20}" title="NIM 5–20 karakter, hanya huruf dan angka" value={data.nim} onChange={(e) => ubah("nim", e.target.value)} className={`${INPUT} uppercase`} placeholder="Contoh: 20211012345" /><span className="mt-1 block text-xs leading-relaxed text-hitam-500">NIM digunakan untuk masuk. Email dipakai untuk pemulihan sandi.</span></label>
      <label className="block"><span className={LABEL}>Username</span><input type="text" autoComplete="username" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_.]{3,24}" title="3–24 karakter: huruf, angka, titik, atau garis bawah" value={data.username} onChange={(e) => ubah("username", e.target.value)} className={INPUT} placeholder="Contoh: marhaen_muda" /><span className="mt-1 block text-xs text-hitam-500">3–24 karakter; gunakan huruf, angka, titik, atau garis bawah.</span></label>
      <label className="block"><span className={LABEL}>Email aktif</span><input type="email" autoComplete="email" required value={data.email} onChange={(e) => ubah("email", e.target.value)} className={INPUT} placeholder="kader@contoh.id" /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className={LABEL}>Cabang (DPC)</span><input type="text" autoComplete="organization" required minLength={3} maxLength={100} value={data.cabangDpc} onChange={(e) => ubah("cabangDpc", e.target.value)} className={INPUT} placeholder="Contoh: DPC Surabaya" /></label>
        <label className="block"><span className={LABEL}>Komisariat</span><input type="text" required minLength={3} maxLength={120} value={data.komisariat} onChange={(e) => ubah("komisariat", e.target.value)} className={INPUT} placeholder="Contoh: Komisariat FISIP Unair" /></label>
      </div>
      <label className="block"><span className={LABEL}>Sandi</span><span className="flex">
        <input type={tampilkanSandi ? "text" : "password"} autoComplete="new-password" required minLength={12} value={data.password} onChange={(e) => ubah("password", e.target.value)} className={`${INPUT} rounded-r-none`} placeholder="Minimal 12 karakter" />
        <button type="button" onClick={() => setTampilkanSandi((v) => !v)} aria-label={tampilkanSandi ? "Sembunyikan sandi" : "Lihat sandi"} className="shrink-0 border-2 border-l-0 border-hitam-300 bg-kertas-100 px-3 text-xs font-semibold text-hitam-700 hover:bg-kertas-200">{tampilkanSandi ? "Sembunyikan" : "Lihat"}</button>
      </span><span className="mt-1 block text-xs text-hitam-500">Gunakan minimal 12 karakter dan simpan sandi dengan aman.</span></label>
      <label className="block"><span className={LABEL}>Ulangi sandi</span><input type={tampilkanSandi ? "text" : "password"} autoComplete="new-password" required minLength={12} value={konfirmasi} onChange={(e) => setKonfirmasi(e.target.value)} className={INPUT} placeholder="Ketik ulang sandi" aria-invalid={Boolean(konfirmasi && konfirmasi !== data.password)} />
        {konfirmasi && <span className={`mt-1 block text-xs ${konfirmasi === data.password ? "text-green-800" : "text-gmnimerah-700"}`}>{konfirmasi === data.password ? "Sandi sudah cocok." : "Sandi belum cocok."}</span>}
      </label>
    </div>

    <button type="submit" disabled={memuat} className="w-full rounded-sm bg-gmnimerah-500 px-5 py-3 font-sans text-sm font-bold uppercase tracking-wide text-white transition-colors hover:bg-gmnimerah-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hitam-900 disabled:cursor-wait disabled:opacity-60">{memuat ? "Mengirim pendaftaran…" : "Daftar sebagai kader"}</button>
    <p className="text-center text-xs text-hitam-500">Sudah punya akun? <Link href="/login" className="font-semibold text-gmnimerah-700 underline underline-offset-2">Masuk di sini</Link></p>
  </form>;
}
