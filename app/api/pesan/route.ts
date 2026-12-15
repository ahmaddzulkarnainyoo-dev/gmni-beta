import { AlgoritmaEnkripsi } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import {
  BATAS_ISI_PESAN,
  ambilTargetDm,
  bolehMulaiPercakapanBaru,
  cariPercakapanSatuLawanSatu,
  notifikasiPesanMasuk,
} from "@/lib/dm";
import { catatAktivitas, perbaruiStreak } from "@/lib/gamifikasi";
import { apakahSalingDiblokir } from "@/lib/blokir";

const BATAS_KIRIM_PER_MENIT = 5;

type BodyKirim = {
  percakapanId?: string;
  penerimaId?: string;
  username?: string;
  isi?: string;
  enkripsiCiphertext?: string;
  enkripsiNonce?: string;
  enkripsiAlgoritma?: "NONE" | "AES_GCM";
  disappearAt?: string;
};

/**
 * Notifikasi kotak masuk ke lawan bicara pada room EKSISTING (best-effort).
 * Sengaja dipisah sebagai fungsi modul: narrowing `user` dari sesi tidak
 * berlaku di dalam closure, jadi pengirim diteruskan sebagai parameter.
 * Pemanggil tidak menunggu (fire-and-forget) agar kegagalan notifikasi tidak
 * menggagalkan pengiriman pesan yang sudah tersimpan.
 */
async function kabarkanLawan(
  percakapanId: string,
  pengirim: { id: string; name: string },
  isi: string,
): Promise<void> {
  const lawan = await prisma.anggotaPercakapan.findFirst({
    where: { percakapanId, userId: { not: pengirim.id } },
    select: { userId: true },
  });
  if (!lawan) return;
  await notifikasiPesanMasuk({
    percakapanId,
    penerimaId: lawan.userId,
    pengirimNama: pengirim.name,
    isi,
  });
}

/** Buat atau pasang kunci simetri percakapan untuk kedua anggota (E2EE). */
async function siapkanKunciPercakapan(
  percakapanId: string,
  userIdA: string,
  userIdB: string,
): Promise<void> {
  const users = await prisma.user.findMany({
    where: { id: { in: [userIdA, userIdB] } },
    select: { id: true, publikKunciEnkripsi: true },
  });
  const publik = Object.fromEntries(
    users.map((u) => [u.id, u.publikKunciEnkripsi]),
  );
  if (!publik[userIdA] || !publik[userIdB]) return;

  const kunciAes = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"],
  );
  const jwk = (await crypto.subtle.exportKey("jwk", kunciAes)) as JsonWebKey;
  const kunciPlain = JSON.stringify(jwk);

  await prisma.$transaction([
    prisma.kunciPercakapan.upsert({
      where: {
        percakapanId_userId_versi: {
          percakapanId,
          userId: userIdA,
          versi: 1,
        },
      },
      create: {
        percakapanId,
        userId: userIdA,
        kunciTerenkripsi: await wrapKeyOaep(kunciPlain, publik[userIdA]!),
        versi: 1,
      },
      update: {
        kunciTerenkripsi: await wrapKeyOaep(kunciPlain, publik[userIdA]!),
      },
    }),
    prisma.kunciPercakapan.upsert({
      where: {
        percakapanId_userId_versi: {
          percakapanId,
          userId: userIdB,
          versi: 1,
        },
      },
      create: {
        percakapanId,
        userId: userIdB,
        kunciTerenkripsi: await wrapKeyOaep(kunciPlain, publik[userIdB]!),
        versi: 1,
      },
      update: {
        kunciTerenkripsi: await wrapKeyOaep(kunciPlain, publik[userIdB]!),
      },
    }),
  ]);
}

/** Wrap plaintext kunci (string) dengan RSA-OAEP menggunakan kunci publik base64 SPKI. */
async function wrapKeyOaep(
  plaintext: string,
  spkiB64: string,
): Promise<string> {
  const encoder = new TextEncoder();
  const spki = Uint8Array.from(atob(spkiB64), (c) => c.charCodeAt(0));
  const pubKey = await crypto.subtle.importKey(
    "spki",
    spki,
    { name: "RSA-OAEP", hash: "SHA-256" },
    true,
    ["encrypt"],
  );
  const wrapped = await crypto.subtle.encrypt(
    { name: "RSA-OAEP" },
    pubKey,
    encoder.encode(plaintext),
  );
  return btoa(String.fromCharCode(...new Uint8Array(wrapped)));
}

/**
 * POST /api/pesan — kirim pesan ke room eksisting atau buat room 1-on-1 baru.
 * Menegakkan aturan profilTersembunyi Fase 2 (dengan pengecualian staf +
 * grandfather room lama).
 */
export async function POST(request: Request) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Harus masuk terlebih dahulu." },
      { status: 401 },
    );
  }
  if (!user.permissions.includes("pesan.kirim")) {
    return NextResponse.json(
      { error: "Akun Anda tidak memiliki izin berkirim pesan." },
      { status: 403 },
    );
  }

  const body = (await request.json()) as BodyKirim;
  if (body.disappearAt !== undefined && typeof body.disappearAt !== "string") {
    return NextResponse.json({ error: "Format waktu pesan sementara tidak valid." }, { status: 400 });
  }
  const isi = body.isi?.trim() ?? "";
  const ciphertext = body.enkripsiCiphertext?.trim() ?? "";
  const nonce = body.enkripsiNonce?.trim() ?? "";
  const algoritma = body.enkripsiAlgoritma ?? AlgoritmaEnkripsi.NONE;
  const disappearAt = body.disappearAt ? new Date(body.disappearAt) : null;

  if (
    body.disappearAt !== undefined &&
    (!disappearAt || Number.isNaN(disappearAt.getTime()) || disappearAt <= new Date() || disappearAt.getTime() > Date.now() + 7 * 24 * 60 * 60_000)
  ) {
    return NextResponse.json(
      { error: "Waktu pesan sementara harus berada dalam 7 hari ke depan." },
      { status: 400 },
    );
  }

  if (!isi && !ciphertext) {
    return NextResponse.json(
      { error: "Isi pesan tidak boleh kosong." },
      { status: 400 },
    );
  }
  if (isi && isi.length > BATAS_ISI_PESAN) {
    return NextResponse.json(
      { error: `Pesan maksimal ${BATAS_ISI_PESAN} karakter.` },
      { status: 400 },
    );
  }
  if (ciphertext && ciphertext.length > BATAS_ISI_PESAN * 4) {
    return NextResponse.json(
      { error: "Pesan terlalu panjang." },
      { status: 400 },
    );
  }

  // Throttle: maks 5 pesan/menit per user (anti-spam).
  const semenitLalu = new Date(Date.now() - 60_000);
  const terkirimBaru = await prisma.pesan.count({
    where: { pengirimId: user.id, tanggal: { gt: semenitLalu } },
  });
  if (terkirimBaru >= BATAS_KIRIM_PER_MENIT) {
    return NextResponse.json(
      { error: "Terlalu banyak pesan. Coba lagi sebentar lagi." },
      { status: 429 },
    );
  }

  const sekarang = new Date();

  // Cabang A: lanjutkan percakapan eksisting.
  if (body.percakapanId) {
    const anggota = await prisma.anggotaPercakapan.findUnique({
      where: {
        percakapanId_userId: { percakapanId: body.percakapanId, userId: user.id },
      },
    });
    if (!anggota) {
      return NextResponse.json(
        { error: "Percakapan tidak ditemukan." },
        { status: 404 },
      );
    }
    const lawan = await prisma.anggotaPercakapan.findFirst({
      where: { percakapanId: body.percakapanId, userId: { not: user.id } },
      select: { userId: true },
    });
    if (lawan && await apakahSalingDiblokir(user.id, lawan.userId)) {
      return NextResponse.json(
        { error: "Pesan tidak dapat dikirim karena interaksi dibatasi oleh pengaturan blokir." },
        { status: 403 },
      );
    }
    const [pesan] = await prisma.$transaction([
      prisma.pesan.create({
        data: {
          percakapanId: body.percakapanId,
          pengirimId: user.id,
          isi: ciphertext || isi,
          nonce: nonce || null,
          algoritma,
          disappearAt,
        },
      }),
      prisma.percakapan.update({
        where: { id: body.percakapanId },
        data: { pesanTerakhirAt: sekarang },
      }),
    ]);
    catatAktivitas(user.id, "AKTIF_HARIAN")
      .then(() => perbaruiStreak(user.id))
      .catch(() => undefined);
    kabarkanLawan(body.percakapanId, user, isi || ciphertext).catch(() => undefined);
    return NextResponse.json(
      { ok: true, percakapanId: body.percakapanId, pesan },
      { status: 201 },
    );
  }

  // Cabang B: percakapan baru — selesaikan identitas target.
  let targetId = body.penerimaId?.trim() || null;
  if (!targetId && body.username?.trim()) {
    const calon = await prisma.user.findUnique({
      where: { username: body.username.trim() },
      select: { id: true },
    });
    targetId = calon?.id ?? null;
  }
  if (!targetId) {
    return NextResponse.json(
      { error: "Tujuan pesan tidak ditemukan." },
      { status: 404 },
    );
  }

  const hasil = await ambilTargetDm(user.id, targetId);
  if (!hasil.ok) {
    return NextResponse.json({ error: hasil.pesan }, { status: hasil.status });
  }
  if (await apakahSalingDiblokir(user.id, targetId)) {
    return NextResponse.json(
      { error: "Pesan tidak dapat dikirim karena interaksi dibatasi oleh pengaturan blokir." },
      { status: 403 },
    );
  }

  // Reuse room 1-on-1 bila sudah ada (idempoten, anti duplikat).
  const lama = await cariPercakapanSatuLawanSatu(user.id, targetId);
  if (lama) {
    const [pesan] = await prisma.$transaction([
      prisma.pesan.create({
        data: {
          percakapanId: lama,
          pengirimId: user.id,
          isi: ciphertext || isi,
          nonce: nonce || null,
          algoritma,
          disappearAt,
        },
      }),
      prisma.percakapan.update({
        where: { id: lama },
        data: { pesanTerakhirAt: sekarang },
      }),
    ]);
    catatAktivitas(user.id, "AKTIF_HARIAN")
      .then(() => perbaruiStreak(user.id))
      .catch(() => undefined);
    kabarkanLawan(lama, user, isi || ciphertext).catch(() => undefined);
    return NextResponse.json(
      { ok: true, percakapanId: lama, pesan },
      { status: 201 },
    );
  }

  if (!bolehMulaiPercakapanBaru(user, hasil.target, null)) {
    return NextResponse.json(
      {
        error:
          "Kader ini menyembunyikan profil dan tidak menerima pesan baru.",
      },
      { status: 403 },
    );
  }

  // Buat room + 2 anggota + pesan pertama atomik.
  const dibuat = await prisma.percakapan.create({
    data: {
      pesanTerakhirAt: sekarang,
      anggota: { create: [{ userId: user.id }, { userId: targetId }] },
      pesan: {
        create: [{
          pengirimId: user.id,
          isi: ciphertext || isi,
          nonce: nonce || null,
          algoritma,
          disappearAt,
        }],
      },
    },
    include: {
      pesan: { orderBy: { tanggal: "asc" }, take: 1 },
      anggota: { select: { userId: true } },
    },
  });

  // Siapkan kunci simetri percakapan untuk E2EE (jika kedua anggota punya kunci publik).
  void siapkanKunciPercakapan(dibuat.id, user.id, targetId);

  // Observability: room 1-on-1 wajib tepat 2 anggota; log bila tidak (data
  // tetap tersimpan — asersi hanya untuk tracing insiden "pesan tidak sampai").
  if (dibuat.anggota.length !== 2) {
    console.error("[pesan] room baru anggota != 2", {
      percakapanId: dibuat.id,
      pengirim: user.id,
      target: targetId,
      jumlah: dibuat.anggota.length,
    });
  }

  // Aktivitas harian pengirim (best-effort, blueprint 8.4).
  catatAktivitas(user.id, "AKTIF_HARIAN")
    .then(() => perbaruiStreak(user.id))
    .catch(() => undefined);

  // Notifikasi kotak masuk penerima (best-effort; room baru → target diketahui).
  notifikasiPesanMasuk({
    percakapanId: dibuat.id,
    penerimaId: targetId,
    pengirimNama: user.name,
    isi: ciphertext || isi,
  }).catch(() => undefined);

  return NextResponse.json(
    { ok: true, percakapanId: dibuat.id, pesan: dibuat.pesan[0] ?? null },
    { status: 201 },
  );
}
