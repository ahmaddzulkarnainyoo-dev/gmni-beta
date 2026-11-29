"use client";

import { useState } from "react";
import Link from "next/link";
import { normalisasiRegistrasi, validasiRegistrasi, type DataRegistrasi } from "@/lib/registrasi";

const LABEL = "mb-1 block font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-600";
const INPUT = "w-full border-2 border-hitam-900 bg-white px-3 py-2 font-sans text-sm text-hitam-900 outline-none transition-colors focus:border-gmnimerah-500";

export function FormRegistrasiKader({ token, pengundang, tokenTidakSah = false }: { token?: string; pengundang?: string; tokenTidakSah?: boolean }) {
  const [data, setData] = useState<DataRegistrasi>({ namaLengkap: "", nim: "", username: "", email: "", password: "", cabangDpc: "", komisariat: "" });
  const [konfirmasi, setKonfirmasi] = useState("");
  const [memuat, setMemuat] = useState(false);
  const [eror, setEror] = useState<string | null>(null);
  const [sukses, setSukses] = useState(false);
  const diundang = Boolean(token && pengundang);
  const ubah = (bidang: keyof DataRegistrasi, nilai: string) => setData((sebelumnya) => ({ ...sebelumnya, [bidang]: nilai }));

  async function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nilai = normalisasiRegistrasi(data);
    const erorValidasi = validasiRegistrasi(nilai);
    if (erorValidasi) return setEror(erorValidasi);
    if (nilai.password !== konfirmasi) return setEror("Konfirmasi sandi tidak sama dengan sandi.");
    setMemuat(true); setEror(null);
    try {
      const res = await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...nilai, ...(token ? { token } : {}) }) });
      const hasil = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !hasil.ok) { setEror(hasil.error ?? "Registrasi gagal. Coba lagi."); setMemuat(false); return; }
      setSukses(true);
    } catch { setEror("Tidak dapat menghubungi server. Coba beberapa saat lagi."); setMemuat(false); }
  }

  if (sukses) return <div className="space-y-4">
    <h1 className="font-serif text-2xl font-extrabold text-hitam-900">{diundang ? "Terdaftar!" : "Pendaftaran Berhasil"}</h1>
    <p role="status" className="border-2 border-hitam-900 bg-kertas-100 px-4 py-3 text-sm leading-relaxed text-hitam-700">{diundang ? "Akun kader berhasil dibuat dan sudah aktif. Silakan masuk untuk mulai menulis dan berdiskusi." : "Akun Anda sedang menunggu verifikasi Admin Redaksi. Anda dapat masuk setelah akun disetujui."}</p>
    <Link href="/login" className="block w-full bg-gmnimerah-500 px-5 py-3 text-center font-sans text-sm font-bold uppercase tracking-wide text-white transition-colors hover:bg-gmnimerah-600">{diundang ? "Masuk Sekarang" : "Ke Halaman Masuk"}</Link>
  </div>;

  return <form onSubmit={kirim} className="space-y-4">
    <div>
      <h1 className="font-serif text-2xl font-extrabold text-hitam-900">Registrasi Kader</h1>
      <p className="mt-1 text-sm text-hitam-500">{diundang ? <>Diundang oleh <strong className="text-hitam-900">{pengundang}</strong>. Setelah dikirim, akun langsung aktif.</> : "Pendaftaran terbuka untuk kader GMNI. Akun aktif setelah diverifikasi Admin Redaksi."}</p>
      <div className="mt-3 border-l-4 border-gmnimerah-500 bg-kertas-100 px-3 py-2 text-xs leading-relaxed text-hitam-700"><p className="font-bold text-hitam-900">Sebelum mendaftar:</p><ol className="mt-1 list-inside list-decimal space-y-0.5"><li>Isi data kader sesuai identitas yang benar.</li><li>Buat sandi minimal 12 karakter dan simpan baik-baik.</li><li>{diundang ? "Gunakan NIM dan sandi untuk masuk setelah pendaftaran selesai." : "Tunggu persetujuan Admin Redaksi sebelum masuk."}</li></ol></div>
      <p className="mt-3 text-xs leading-relaxed text-hitam-500">Data nama, NIM, email, DPC, dan komisariat digunakan untuk verifikasi kader dan pengelolaan komunitas internal. Data ini tidak ditampilkan sebagai bagian dari artikel tanpa pengaturan visibilitas yang sesuai.</p>
      {tokenTidakSah && <p className="mt-2 border border-hitam-300 bg-kertas-100 px-3 py-2 text-xs leading-relaxed text-hitam-600">Tautan undangan tidak valid atau sudah dipakai. Kamu tetap bisa melanjutkan pendaftaran terbuka.</p>}
    </div>
    {eror && <p role="alert" className="border-2 border-gmnimerah-500 bg-gmnimerah-50 px-3 py-2 text-sm font-semibold text-gmnimerah-700">{eror}</p>}
    <label className="block"><span className={LABEL}>Nama Lengkap</span><input type="text" required minLength={3} maxLength={100} value={data.namaLengkap} onChange={(e) => ubah("namaLengkap", e.target.value)} className={INPUT} placeholder="Nama lengkap sesuai identitas kader" /></label>
    <label className="block"><span className={LABEL}>NIM</span><input type="text" required pattern="[A-Za-z0-9]{5,20}" title="NIM 5-20 karakter, hanya huruf dan angka" value={data.nim} onChange={(e) => ubah("nim", e.target.value)} className={`${INPUT} uppercase`} placeholder="mis. 20211012345" /><span className="mt-1 block text-xs text-hitam-500">NIM menjadi identitas masuk kader; email digunakan untuk pemulihan sandi.</span></label>
    <label className="block"><span className={LABEL}>Username</span><input type="text" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_.]{3,24}" title="Huruf, angka, titik, atau garis bawah (3-24 karakter)" value={data.username} onChange={(e) => ubah("username", e.target.value)} className={INPUT} placeholder="mis. marhaen_muda" /></label>
    <label className="block"><span className={LABEL}>Email</span><input type="email" required value={data.email} onChange={(e) => ubah("email", e.target.value)} className={INPUT} placeholder="kader@contoh.id" /></label>
    <div className="grid gap-4 sm:grid-cols-2"><label className="block"><span className={LABEL}>Cabang (DPC)</span><input type="text" required minLength={3} maxLength={100} value={data.cabangDpc} onChange={(e) => ubah("cabangDpc", e.target.value)} className={INPUT} placeholder="mis. DPC Surabaya" /></label><label className="block"><span className={LABEL}>Komisariat</span><input type="text" required minLength={3} maxLength={120} value={data.komisariat} onChange={(e) => ubah("komisariat", e.target.value)} className={INPUT} placeholder="mis. Komisariat FISIP Unair" /></label></div>
    <div className="grid gap-4 sm:grid-cols-2"><label className="block"><span className={LABEL}>Sandi</span><input type="password" required minLength={12} value={data.password} onChange={(e) => ubah("password", e.target.value)} className={INPUT} placeholder="Minimal 12 karakter" /></label><label className="block"><span className={LABEL}>Konfirmasi Sandi</span><input type="password" required minLength={12} value={konfirmasi} onChange={(e) => setKonfirmasi(e.target.value)} className={INPUT} placeholder="Ulangi sandi" /></label></div>
    <button type="submit" disabled={memuat} className="w-full bg-gmnimerah-500 px-5 py-3 font-sans text-sm font-bold uppercase tracking-wide text-white transition-colors hover:bg-gmnimerah-600 disabled:opacity-50">{memuat ? "Memproses..." : "Daftar sebagai Kader"}</button>
  </form>;
}
