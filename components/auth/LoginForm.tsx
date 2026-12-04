"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getSession, signIn } from "next-auth/react";
import Link from "next/link";
import { bolehMasukAdmin } from "@/lib/nav";
import { Spinner } from "@/components/ui/Spinner";

/**
 * Formulir masuk (Credentials + langkah 2FA) — dikirim ke endpoint NextAuth.
 * Setelah sukses: Admin/Editor langsung diarahkan ke /admin, kader ke
 * callbackUrl yang aman atau /dasbor. Saat memeriksa, tombol memuat spinner
 * + disabled (anti double-click) + aria-busy.
 */
export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl");
  const tujuan = callbackUrl && callbackUrl.startsWith("/") ? callbackUrl : "/dasbor";

  const [identitas, setIdentitas] = useState("");
  const [sandi, setSandi] = useState("");
  const [tampilkanSandi, setTampilkanSandi] = useState(false);
  const [otp, setOtp] = useState("");
  const [langkahOtp, setLangkahOtp] = useState(false);
  const [metodeOtp, setMetodeOtp] = useState<"authenticator" | "recovery">(
    "authenticator",
  );
  const [memuat, setMemuat] = useState(false);
  const [mengalihkan, setMengalihkan] = useState(false);
  const [eror, setEror] = useState<string | null>(null);

  async function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMemuat(true);
    setEror(null);

    // Browser autofill terkadang mengisi DOM tanpa memicu onChange React.
    // Ambil nilai langsung dari form agar kredensial tersimpan tetap terkirim.
    const formData = new FormData(e.currentTarget);
    const identitasKirim = String(formData.get("email") ?? identitas).trim();
    const sandiKirim = String(formData.get("password") ?? sandi);
    const otpKirim = String(formData.get("otpToken") ?? otp);
    setIdentitas(identitasKirim);
    setSandi(sandiKirim);
    if (!identitasKirim || !sandiKirim) {
      setEror("Isi NIM/email/username dan sandi sebelum masuk.");
      setMemuat(false);
      return;
    }

    const hasil = await signIn("credentials", {
      redirect: false,
      email: identitasKirim,
      password: sandiKirim,
      ...(langkahOtp ? { otpToken: otpKirim } : {}),
    }).catch(() => null);
    if (!hasil) {
      setEror("Server login tidak merespons. Periksa koneksi lalu coba lagi.");
      setMemuat(false);
      return;
    }
    if (hasil?.error) {
      if (hasil.error === "OTP_REQUIRED") {
        // Sandi benar, akun ber-2FA: lanjut ke langkah kode 6 digit.
        setLangkahOtp(true);
        setMemuat(false);
        return;
      }
      if (hasil.error === "OTP_INVALID") {
        setEror(
          metodeOtp === "recovery"
            ? "Kode pemulihan tidak cocok atau sudah pernah digunakan. Setiap kode hanya bisa dipakai sekali."
            : "Kode authenticator tidak valid. Pastikan waktunya tersinkron, lalu coba lagi.",
        );
        setMemuat(false);
        return;
      }
      if (hasil.error === "OTP_TERKUNCI") {
        setEror(
          "Batas percobaan tercapai. Kode yang benar masih bisa digunakan; kalau tetap ditolak, tunggu 15 menit lalu coba lagi.",
        );
        setMemuat(false);
        return;
      }
      if (hasil.error === "AUTH_SERVER") {
        // Sekat infra: DB tidak terjangkau — BUKAN kredensial salah.
        setEror(
          "Server autentikasi sedang bermasalah (database tidak terjangkau). Coba lagi beberapa saat.",
        );
        setMemuat(false);
        return;
      }
      if (hasil.error === "LOGIN_IDENTIFIER_NOT_FOUND") {
        setEror("NIM, email, atau username admin tidak ditemukan. Periksa kembali penulisannya.");
        setMemuat(false);
        return;
      }
      if (hasil.error === "LOGIN_PASSWORD_INVALID") {
        setEror("Sandi yang kamu masukkan salah. Periksa kembali sandi.");
        setMemuat(false);
        return;
      }
      if (hasil.error === "LOGIN_ACCOUNT_INACTIVE") {
        setEror("Sandi benar, tetapi akun belum aktif atau sedang ditangguhkan. Hubungi admin.");
        setMemuat(false);
        return;
      }
      // Kembali ke langkah awal bila kredensial dasar yang salah.
      setLangkahOtp(false);
      setOtp("");
      setMetodeOtp("authenticator");
      setEror("Login gagal karena terjadi kesalahan. Coba lagi beberapa saat.");
      setMemuat(false);
      return;
    }
    const tujuanAkhir = await tujuanAdmin(tujuan);
    setMengalihkan(true);
    router.push(tujuanAkhir);
    router.refresh();
  }

  /** Tujuan pasca-login: Admin/Editor → /admin, kader → callbackUrl aman. */
  async function tujuanAdmin(fallback: string): Promise<string> {
    try {
      const sesi = await getSession();
      const roleNama = sesi?.user?.roleNama ?? null;
      if (bolehMasukAdmin(roleNama)) return "/admin";
    } catch {
      // Gagal baca sesi (offline sesaat) — pakai fallback aman.
    }
    return fallback;
  }

  return (
    <form onSubmit={kirim} className="space-y-4">
      <div>
        <h1 className="font-serif text-2xl font-extrabold text-hitam-900">
          Masuk Kader
        </h1>
        <p className="mt-1 text-sm text-hitam-500">
          Gunakan NIM, email akun lama, atau username admin beserta sandi yang
          terdaftar.
        </p>
      </div>

      {eror && (
        <p
          role="alert"
          className="border-2 border-gmnimerah-500 bg-gmnimerah-50 px-3 py-2 text-sm font-semibold text-gmnimerah-700"
        >
          {eror}
        </p>
      )}

      <label className="block">
        <span className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-600">
          NIM / Email / Username Admin
        </span>
        <input
          type="text"
          name="email"
          required
          autoComplete="username"
          value={identitas}
          onChange={(e) => setIdentitas(e.target.value)}
          className="w-full border-2 border-hitam-900 bg-white px-3 py-2 font-sans text-sm uppercase text-hitam-900 outline-none transition-colors focus:border-gmnimerah-500"
          placeholder="NIM, email, atau username admin"
        />
      </label>

      <label className="block" htmlFor="login-password">
        <span className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-600">
          Sandi
        </span>
      </label>
      <div className="relative">
        <input
          id="login-password"
          name="password"
          type={tampilkanSandi ? "text" : "password"}
          required
          autoComplete="current-password"
          value={sandi}
          onChange={(e) => setSandi(e.target.value)}
          className="w-full border-2 border-hitam-900 bg-white px-3 py-2 pr-24 font-sans text-sm text-hitam-900 outline-none transition-colors focus:border-gmnimerah-500"
          placeholder="••••••••"
        />
        <button
          type="button"
          aria-pressed={tampilkanSandi}
          aria-label={tampilkanSandi ? "Sembunyikan sandi" : "Tampilkan sandi"}
          onClick={() => setTampilkanSandi((terlihat) => !terlihat)}
          className="absolute inset-y-0 right-0 inline-flex min-w-20 items-center justify-center px-3 text-xs font-semibold text-hitam-700 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-500"
        >
          {tampilkanSandi ? "Sembunyikan" : "Tampilkan"}
        </button>
      </div>

      <button
        type="submit"
        disabled={memuat || (langkahOtp && otp.trim().length === 0)}
        aria-busy={memuat}
        className="inline-flex w-full items-center justify-center gap-2.5 bg-gmnimerah-500 px-5 py-3 font-sans text-sm font-bold uppercase tracking-wide text-white transition-colors hover:bg-gmnimerah-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {memuat && <Spinner />}
        {memuat
          ? mengalihkan
            ? "Membuka dasbor..."
            : "Memeriksa..."
          : langkahOtp
            ? "Verifikasi Kode"
            : "Masuk"}
      </button>

      {langkahOtp && (
        <div className="space-y-3">
          <div
            className="grid grid-cols-2 gap-2"
            role="group"
            aria-label="Pilih jenis kode keamanan"
          >
            <button
              type="button"
              aria-pressed={metodeOtp === "authenticator"}
              onClick={() => {
                setMetodeOtp("authenticator");
                setOtp("");
                setEror(null);
              }}
              className={`border-2 px-3 py-2 text-xs font-bold ${metodeOtp === "authenticator" ? "border-hitam-900 bg-hitam-900 text-white" : "border-hitam-300 bg-white text-hitam-700"}`}
            >
              Authenticator
            </button>
            <button
              type="button"
              aria-pressed={metodeOtp === "recovery"}
              onClick={() => {
                setMetodeOtp("recovery");
                setOtp("");
                setEror(null);
              }}
              className={`border-2 px-3 py-2 text-xs font-bold ${metodeOtp === "recovery" ? "border-hitam-900 bg-hitam-900 text-white" : "border-hitam-300 bg-white text-hitam-700"}`}
            >
              Kode pemulihan
            </button>
          </div>
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-600">
              {metodeOtp === "recovery"
                ? "Kode Pemulihan"
                : "Kode Authenticator 6 Digit"}
            </span>
            <input
              type="text"
              name="otpToken"
              required
              inputMode={metodeOtp === "recovery" ? "text" : "numeric"}
              autoComplete={metodeOtp === "recovery" ? "off" : "one-time-code"}
              autoCapitalize={metodeOtp === "recovery" ? "characters" : "off"}
              spellCheck={false}
              autoFocus
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className={`w-full border-2 border-hitam-900 bg-white px-3 py-2 text-center font-mono text-xl font-bold text-hitam-900 outline-none transition-colors focus:border-gmnimerah-500 ${metodeOtp === "recovery" ? "tracking-widest" : "tracking-[0.5em]"}`}
              placeholder={metodeOtp === "recovery" ? "XXXX-XXXX" : "••••••"}
            />
            <span className="mt-1 block text-xs text-hitam-500">
              {metodeOtp === "recovery"
                ? "Masukkan satu kode pemulihan yang tersimpan. Kode ini berisi huruf dan angka, dan hanya berlaku sekali."
                : "Buka aplikasi authenticator kamu dan masukkan kode terbaru yang terdiri dari 6 digit."}
            </span>
          </label>
        </div>
      )}

      <p className="pt-1 text-center text-sm text-hitam-500">
        Lupa sandi?{" "}
        <Link
          href="/lupa-password"
          className="font-semibold text-gmnimerah-600 underline decoration-2 underline-offset-4"
        >
          Pulihkan di sini
        </Link>
      </p>
    </form>
  );
}
