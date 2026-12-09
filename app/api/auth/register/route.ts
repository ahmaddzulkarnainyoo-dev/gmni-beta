import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { normalisasiRegistrasi, validasiRegistrasi } from "@/lib/registrasi";

const ROLE_KONTRIBUTOR = "Kontributor";

// Rate-limit in-memory pendaftaran terbuka (Q5): maks 1 kiriman per IP
// tiap 60 detik — cukup untuk portal kader tanpa dependensi eksternal.
const BATAS_DETIK = 60;
const kirimanTerakhir = new Map<string, number>();

function alamatIpDari(request: Request): string {
  const header =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip")?.trim();
  return header && header.length > 0 ? header : "tanpa-ip";
}

function lewatBatas(ip: string): boolean {
  const sekarang = Date.now();
  const terakhir = kirimanTerakhir.get(ip) ?? 0;
  if (sekarang - terakhir < BATAS_DETIK * 1000) return false;
  kirimanTerakhir.set(ip, sekarang);
  return true;
}

function kodePrisma(error: unknown): string | null {
  return error instanceof Prisma.PrismaClientKnownRequestError
    ? error.code
    : null;
}

function pesanBenturanUnik(error: Prisma.PrismaClientKnownRequestError): string {
  const target = error.meta?.target;
  const kolom = Array.isArray(target) ? target.join(" ") : String(target ?? "");
  if (kolom.includes("nim")) return "NIM ini sudah terdaftar. Periksa kembali NIM atau hubungi Admin Redaksi.";
  if (kolom.includes("email")) return "Email ini sudah digunakan. Coba alamat email lain atau hubungi Admin Redaksi.";
  if (kolom.includes("username")) return "Username ini sudah digunakan. Pilih username lain.";
  return "Sebagian data akun sudah terdaftar. Periksa NIM, email, dan username, lalu coba masuk bila sebelumnya sudah mendaftar.";
}

async function pastikanBelumTerdaftar(
  nim: string,
  email: string,
  username: string,
): Promise<string | null> {
  const [nimAda, emailAda, usernameAda] = await Promise.all([
    prisma.user.findUnique({ where: { nim } }),
    prisma.user.findUnique({ where: { email } }),
    prisma.user.findUnique({ where: { username } }),
  ]);
  if (nimAda) return "NIM sudah terdaftar. Hubungi Admin Redaksi bila ini NIM Anda.";
  if (emailAda || usernameAda) {
    return "Email atau username sudah terdaftar. Gunakan lainnya.";
  }
  return null;
}

/**
 * Pendaftaran kader — dua mode:
 * 1. Invite legacy (blueprint 6.3): `token` sah dari kader AKTIF →
 *    akun langsung AKTIF, token sekali pakai (retained 100%).
 * 2. Pendaftaran terbuka: tanpa token → akun PENDING, wajib verifikasi
 *    Admin Redaksi di /admin/pengguna sebelum bisa login.
 */
export async function POST(request: Request) {
  const requestId = globalThis.crypto.randomUUID();
  let tahap = "menerima_formulir";
  try {
    const body = (await request.json()) as {
      token?: string;
      namaLengkap?: string;
      nim?: string;
      username?: string;
      email?: string;
      password?: string;
      cabangDpc?: string;
      komisariat?: string;
      cabangKomisariat?: string; // legacy (form lama, satu field gabungan)
    };

    const token = body.token?.trim() || null;
    const namaLengkap = body.namaLengkap?.trim() ?? "";
    const nim = body.nim?.trim().toUpperCase() ?? "";
    const username = body.username?.trim().toLowerCase() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";

    // Backfill data lama (Q-audit 1): pemisahan cabang/komisariat. Form baru
    // mengirim dua field; form lama (invite legacy) mengirim satu gabungan
    // "DPC X / Komisariat Y" — dipilah otomatis ke dua kolom baru.
    let cabangDpc = body.cabangDpc?.trim() || "";
    let komisariat = body.komisariat?.trim() || "";
    const gabunganLama = body.cabangKomisariat?.trim() || "";
    if (gabunganLama && (!cabangDpc || !komisariat)) {
      const bagian = gabunganLama
        .split("/")
        .map((s) => s.trim())
        .filter(Boolean);
      if (!cabangDpc && bagian.length >= 2) cabangDpc = bagian[0];
      if (!komisariat) {
        komisariat = bagian.length >= 2 ? bagian.slice(1).join(" / ") : bagian[0] ?? "";
      }
    }

    const dataRegistrasi = normalisasiRegistrasi({
      namaLengkap,
      nim,
      username,
      email,
      password,
      cabangDpc,
      komisariat,
    });
    tahap = "memvalidasi_formulir";
    const erorValidasi = validasiRegistrasi(dataRegistrasi);
    if (erorValidasi) {
      return NextResponse.json(
        { error: erorValidasi ?? "Data pendaftaran tidak lengkap." },
        { status: 400 },
      );
    }

    // Kolom legacy tetap disinkronkan agar tampilan lama tidak kosong.
    const cabangKomisariat = [cabangDpc, komisariat].filter(Boolean).join(" / ");

    if (!lewatBatas(alamatIpDari(request))) {
      return NextResponse.json(
        { error: "Terlalu sering mendaftar. Tunggu sebentar lalu coba lagi." },
        { status: 429 },
      );
    }

    tahap = "memeriksa_data_terdaftar";
    const erorUnik = await pastikanBelumTerdaftar(nim, email, username);
    if (erorUnik) {
      return NextResponse.json({ error: erorUnik }, { status: 409 });
    }

    // Lookup token undangan: prima TokenUndangan global (generator admin),
    // fallback token legacy yang menempel pada kader (backward compat Q2).
    let pengundang: { id: string; email: string } | null = null;
    let undanganGlobalId: string | null = null;
    if (token) {
      tahap = "memeriksa_undangan";
      const undanganGlobal = await prisma.tokenUndangan.findUnique({
        where: { token },
        include: { dibuatOleh: { select: { id: true, email: true, statusAkun: true } } },
      });
      if (
        undanganGlobal &&
        !undanganGlobal.dipakaiAt &&
        undanganGlobal.dibuatOleh?.statusAkun === "AKTIF"
      ) {
        undanganGlobalId = undanganGlobal.id;
        pengundang = {
          id: undanganGlobal.dibuatOleh.id,
          email: undanganGlobal.dibuatOleh.email,
        };
      } else {
        const legacy = await prisma.user.findUnique({
          where: { tokenUndangan: token },
          select: { id: true, email: true, statusAkun: true },
        });
        if (legacy && legacy.statusAkun === "AKTIF") {
          pengundang = { id: legacy.id, email: legacy.email };
        }
      }
    }
    // Mode invite: token harus sah dari kader AKTIF / generator admin.
    if (token && !pengundang) {
      return NextResponse.json(
        { error: "Token undangan tidak valid atau sudah dipakai." },
        { status: 400 },
      );
    }

    tahap = "memeriksa_peran_kader";
    const role = await prisma.role.findUnique({ where: { nama: ROLE_KONTRIBUTOR } });
    if (!role) {
      return NextResponse.json(
        { error: "Role Kontributor belum tersedia di database." },
        { status: 500 },
      );
    }

    tahap = "mengenkripsi_sandi";
    const passwordHash = await hash(password, 12);

    // Mode invite: kader baru langsung AKTIF. Token global ditandai dipakai;
    // token legacy kader dikosongkan (sekali pakai).
    if (pengundang) {
      let kaderUndang;
      tahap = "menyimpan_akun_undangan";
      try {
        kaderUndang = await prisma.$transaction(
          async (tx) => {
            if (undanganGlobalId) {
              const diklaim = await tx.tokenUndangan.updateMany({
                where: { id: undanganGlobalId, dipakaiAt: null },
                data: { dipakaiAt: new Date() },
              });
              if (diklaim.count !== 1) throw new Error("UNDANGAN_SUDAH_DIPAKAI");
            } else {
              const diklaim = await tx.user.updateMany({
                where: { id: pengundang.id, tokenUndangan: token },
                data: { tokenUndangan: null },
              });
              if (diklaim.count !== 1) throw new Error("UNDANGAN_SUDAH_DIPAKAI");
            }
            return tx.user.create({
          data: {
            namaLengkap: dataRegistrasi.namaLengkap,
            nim: dataRegistrasi.nim,
            username: dataRegistrasi.username,
            email: dataRegistrasi.email,
            passwordHash,
            cabangKomisariat,
            cabangDpc: cabangDpc || null,
            komisariat,
            roleId: role.id,
            diundangOlehId: pengundang.id,
          },
            });
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );
      } catch (error) {
        if (error instanceof Error && error.message === "UNDANGAN_SUDAH_DIPAKAI") {
          return NextResponse.json(
            { error: "Token undangan tidak valid atau sudah dipakai." },
            { status: 409 },
          );
        }
        throw error;
      }

      console.log(`[registrasi] Akun undangan berhasil dibuat; ref=${requestId}`);
      return NextResponse.json({ ok: true, email: kaderUndang.email, mode: "undang" });
    }

    // Mode pendaftaran terbuka: akun PENDING, menunggu verifikasi admin.
    tahap = "menyimpan_akun_pendaftaran";
    const kader = await prisma.user.create({
      data: {
        namaLengkap: dataRegistrasi.namaLengkap,
        nim: dataRegistrasi.nim,
        username: dataRegistrasi.username,
        email: dataRegistrasi.email,
        passwordHash,
        cabangKomisariat,
        cabangDpc: cabangDpc || null,
        komisariat,
        roleId: role.id,
        statusAkun: "PENDING",
      },
    });
    await prisma.auditLog
      .create({
        data: {
          aktorId: null,
          aksi: "user.daftar_pending",
          entitasTipe: "User",
          entitasId: kader.id,
          dataSesudah: { nim, email, username, cabangDpc: cabangDpc || null, komisariat },
        },
      })
      .catch(() => undefined);

    console.log(`[registrasi] Pendaftaran baru menunggu verifikasi; ref=${requestId}`);
    return NextResponse.json({ ok: true, email: kader.email, mode: "verifikasi" });
  } catch (error) {
    const prismaCode = kodePrisma(error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && prismaCode === "P2002") {
      console.info(`[registrasi] Data berbenturan (${tahap}); ref=${requestId}`);
      return NextResponse.json(
        { error: pesanBenturanUnik(error), reference: requestId },
        { status: 409 },
      );
    }

    // Catat tahap dan kode teknis agar kegagalan produksi dapat ditelusuri
    // tanpa menyimpan data pendaftar, isi formulir, atau sandi ke log.
    console.error(
      `[registrasi] Gagal pada tahap ${tahap}; ref=${requestId}; prisma=${prismaCode ?? "non-prisma"}`,
    );
    const databaseTidakTersedia = ["P1001", "P1002", "P1008", "P1017"].includes(prismaCode ?? "");
    return NextResponse.json(
      {
        error: databaseTidakTersedia
          ? "Layanan pendaftaran sedang sulit terhubung ke database. Data belum berhasil dikirim; tunggu sebentar lalu coba lagi."
          : "Pendaftaran belum berhasil diproses. Coba lagi beberapa saat. Jika masih gagal, hubungi Admin Redaksi dan sertakan kode bantuan ini.",
        reference: requestId,
      },
      { status: 500 },
    );
  }
}
