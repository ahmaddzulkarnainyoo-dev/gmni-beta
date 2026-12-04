import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { prisma, ensureDbConnection } from "@/lib/prisma";
import { bolehMasukAdmin } from "@/lib/nav";
import {
  normalisasiKodePemulihan,
  verifikasiTotp,
} from "@/lib/totp";

/**
 * Konfigurasi NextAuth/Auth.js info Marhaen.
 *
 * Strategi: Credentials (email + sandi [+ OTP 2FA]) + sesi JWT. Pengguna
 * divalidasi langsung terhadap tabel User (Prisma), sandi dicek dengan
 * bcryptjs. Informasi role + permission disematkan ke token JWT agar RBAC
 * (blueprint Bagian 5) bisa dijalankan di server tanpa query DB berulang.
 *
 * 2FA TOTP (Sub-Fase 4.2, kebijakan opsional): bila `is2FAEnabled` true,
 * `authorize` melempar Error("OTP_REQUIRED") saat kode belum disertakan,
 * Error("OTP_INVALID") saat kode salah, dan Error("OTP_TERKUNCI") saat
 * akun dikunci sementara akibat 5x gagal beruntun (15 menit). Kesalahan
 * identitas, sandi, dan status akun juga diberi kode terpisah untuk UI login.
 * Melempar Error (bukan return null) agar kode spesifik sampai ke client.
 */

// Batas brute-force OTP: 5x gagal → kunci 15 menit.
const BATAS_GAGAL_OTP = 5;
const DURASI_KUNCI_MS = 15 * 60 * 1000;
const AUTH_SECRET = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;

// Jangan mengambil seluruh kolom User saat login. Kolom fitur opsional yang
// belum termigrasi di environment lama tidak boleh memblokir autentikasi.
const AUTH_USER_SELECT = {
  id: true,
  email: true,
  namaLengkap: true,
  username: true,
  roleId: true,
  statusAkun: true,
  passwordHash: true,
  is2FAEnabled: true,
  totpSecret: true,
  totpKunciSampai: true,
  totpUpayaGagal: true,
  recoveryKodes: true,
  role: { select: { nama: true, permissions: { select: { permission: { select: { kode: true } } } } } },
} as const;

if (process.env.NODE_ENV === "production" && !AUTH_SECRET) {
  throw new Error("AUTH_SECRET atau NEXTAUTH_SECRET wajib diatur di production.");
}

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // sesi berjalan 8 jam, kemudian paksa login ulang
    updateAge: 2 * 60 * 60, // refresh token setidaknya setiap 2 jam
  },
  secret: AUTH_SECRET,
  cookies: {
    sessionToken: {
      name:
        process.env.NODE_ENV === "production" &&
        (process.env.NEXTAUTH_URL?.startsWith("https://") ?? true)
          ? "__Secure-next-auth.session-token"
          : "next-auth.session-token",
      options: {
        httpOnly: true,
        sameSite: "strict", // cegah CSRF / pelacakan lintas situs
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
  pages: {
    signIn: "/login",
    signOut: "/keluar",
    error: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Kredensial Kader",
      credentials: {
        email: { label: "NIM atau Email", type: "text" },
        password: { label: "Sandi", type: "password" },
        otpToken: { label: "Kode 2FA", type: "text" },
      },
      async authorize(credentials) {
        // Identitas utama: NIM kader (uppercase). Fallback: email — untuk akun
        // admin/legacy yang belum memiliki NIM (anti-lockout).
        const identitas = credentials?.email?.trim() ?? "";
        const sandi = credentials?.password;
        if (!identitas || !sandi) return null;
        const nimUpper = identitas.toUpperCase();
        const emailLower = identitas.toLowerCase();
        const bentukEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(identitas);

        // === SEKAT INFRA vs KREDENSIAL ================================
        // Gagal koneksi DB (Supabase pooler timeout dll.) TIDAK boleh
        // tersamar sebagai "kredensial salah": lempar kode AUTH_SERVER
        // (log server berisi penyebab asli), client menampilkan pesan
        // khusus. Kredensial salah tetap return null (CredentialsSignin).
        // Pastikan DB terjangkau sebelum query kredensial. Jika pooler
        // Supabase bermasalah, lempar AUTH_SERVER segera tanpa menunggu
        // timeout per-query (30+ detik) agar respons ke client cepat.
        const dbSiap = await ensureDbConnection();
        if (!dbSiap) {
          console.error(
            `[auth] Database tidak terjangkau untuk ${identitas} — pooler Supabase down.`,
          );
          throw new Error("AUTH_SERVER");
        }

        let user;
        try {
          user = await prisma.user.findUnique({
            where: { nim: nimUpper },
            select: AUTH_USER_SELECT,
          });
          if (!user && bentukEmail) {
            // Fallback email (backward compat) + pencarian case-insensitive.
            user = await prisma.user.findUnique({
              where: { email: emailLower },
              select: AUTH_USER_SELECT,
            });
            if (!user) {
              user = await prisma.user.findFirst({
                where: { email: { equals: emailLower, mode: "insensitive" } },
                select: AUTH_USER_SELECT,
              });
            }
          }
          if (!user && !bentukEmail) {
            // Akun admin seed tidak memiliki NIM; izinkan username admin
            // sebagai identitas tanpa mengubah metode login akun kader.
            const admin = await prisma.user.findFirst({
              where: { username: { equals: identitas, mode: "insensitive" } },
              select: AUTH_USER_SELECT,
            });
            if (admin && bolehMasukAdmin(admin.role.nama)) user = admin;
          }
        } catch (e) {
          console.error(
            `[auth] DB tidak terjangkau saat memeriksa ${identitas}:`,
            e instanceof Error ? e.message : e,
          );
          throw new Error("AUTH_SERVER");
        }
        if (!user) {
          console.warn(
            `[auth] kredensial ditolak (${identitas}): akun tidak ditemukan`,
          );
          throw new Error("LOGIN_IDENTIFIER_NOT_FOUND");
        }

        let cocok: boolean;
        try {
          cocok = await compare(sandi, user.passwordHash);
        } catch (e) {
          console.error(
            "[auth] gagal memverifikasi hash sandi:",
            e instanceof Error ? e.message : e,
          );
          throw new Error("AUTH_SERVER");
        }
        if (!cocok) throw new Error("LOGIN_PASSWORD_INVALID");
        if (user.statusAkun !== "AKTIF") {
          console.warn(
            `[auth] kredensial ditolak (${identitas}): status ${user.statusAkun}`,
          );
          throw new Error("LOGIN_ACCOUNT_INACTIVE");
        }

        // Gate 2FA: hanya untuk akun yang mengaktifkannya (opsional).
        if (user.is2FAEnabled && user.totpSecret) {
          const otp = (credentials?.otpToken ?? "").replace(/[\s-]/g, "");
          if (!otp) throw new Error("OTP_REQUIRED");

          let sah = verifikasiTotp(user.totpSecret, otp);

          // Fallback: kode pemulihan sekali pakai (bcrypt hash, dikonsumsi).
          let indeksPemulihan = -1;
          if (!sah && user.recoveryKodes.length > 0) {
            const normal = normalisasiKodePemulihan(otp);
            for (let i = 0; i < user.recoveryKodes.length; i += 1) {
              // Bandingkan dengan & tanpa strip agar kode lama tetap valid.
              if (
                (await compare(normal, user.recoveryKodes[i])) ||
                (await compare(otp.toUpperCase(), user.recoveryKodes[i]))
              ) {
                indeksPemulihan = i;
                break;
              }
            }
            if (indeksPemulihan >= 0) sah = true;
          }

          if (!sah) {
            // Jangan menutup form OTP sebelum pengguna bisa mengirim kode.
            // Saat lock masih aktif, kode yang benar (TOTP atau recovery)
            // tetap memulihkan sesi; kode salah tetap ditolak sampai lock habis.
            const terkunci =
              user.totpKunciSampai !== null &&
              user.totpKunciSampai > new Date();
            if (terkunci) {
              console.warn("[auth] verifikasi 2FA ditolak: akun masih terkunci.");
              throw new Error("OTP_TERKUNCI");
            }

            const gagal = user.totpUpayaGagal + 1;
            await prisma.user.update({
              where: { id: user.id },
              data:
                gagal >= BATAS_GAGAL_OTP
                  ? {
                      totpUpayaGagal: 0,
                      totpKunciSampai: new Date(Date.now() + DURASI_KUNCI_MS),
                    }
                  : { totpUpayaGagal: gagal },
            });
            console.warn(
              `[auth] verifikasi 2FA ditolak: kode tidak cocok (percobaan ${gagal}/${BATAS_GAGAL_OTP}).`,
            );
            throw new Error(
              gagal >= BATAS_GAGAL_OTP ? "OTP_TERKUNCI" : "OTP_INVALID",
            );
          }

          // Kode sah: reset limiter; konsumsi kode pemulihan bila dipakai.
          try {
            await prisma.user.update({
              where: { id: user.id },
              data: {
                totpUpayaGagal: 0,
                totpKunciSampai: null,
                ...(indeksPemulihan >= 0
                  ? {
                      recoveryKodes: user.recoveryKodes.filter(
                        (_, i) => i !== indeksPemulihan,
                      ),
                    }
                  : {}),
              },
            });
          } catch (e) {
            console.error(
              "[auth] kode 2FA benar, tetapi pembaruan status/kode pemulihan gagal:",
              e instanceof Error ? e.message : e,
            );
            throw new Error("AUTH_SERVER");
          }
        }

        return {
          id: user.id,
          email: user.email,
          name: user.namaLengkap,
          username: user.username,
          roleId: user.roleId,
          roleNama: user.role.nama,
          permissions: user.role.permissions.map((rp) => rp.permission.kode),
          twoFactorEnabled: user.is2FAEnabled,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.username = user.username;
        token.roleId = user.roleId;
        token.roleNama = user.roleNama;
        token.permissions = user.permissions;
        token.twoFactorEnabled = user.twoFactorEnabled;
      }
      if (trigger === "update" && session?.name) token.name = session.name;
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id ?? "";
        session.user.username = token.username;
        session.user.roleId = token.roleId;
        session.user.roleNama = token.roleNama;
        session.user.permissions = token.permissions ?? [];
        session.user.twoFactorEnabled = token.twoFactorEnabled;
      }
      return session;
    },
  },
};
