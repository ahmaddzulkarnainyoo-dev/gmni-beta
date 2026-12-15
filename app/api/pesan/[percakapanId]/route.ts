import { AlgoritmaEnkripsi, Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";

const BATAS_MAKS = 100;
const BATAS_EDIT_MENIT = 15;

/** GET /api/pesan/[percakapanId] — riwayat + tandai dibaca (bukan anggota → 404). */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ percakapanId: string }> },
) {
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

  const { percakapanId } = await params;
  const anggota = await prisma.anggotaPercakapan.findUnique({
    where: { percakapanId_userId: { percakapanId, userId: user.id } },
  });
  // Sengaja 404 (bukan 403) agar ID room tak bisa di-enumerasi.
  if (!anggota) {
    return NextResponse.json(
      { error: "Percakapan tidak ditemukan." },
      { status: 404 },
    );
  }

  const ruang = await prisma.percakapan.findUnique({
    where: { id: percakapanId },
    select: { modeBurner: true, ttlAt: true },
  });
  if (ruang?.modeBurner && ruang.ttlAt && ruang.ttlAt <= new Date()) {
    await prisma.percakapan.delete({ where: { id: percakapanId } });
    return NextResponse.json(
      { error: "Room Burner sudah kedaluwarsa dan pesannya telah dihapus." },
      { status: 410 },
    );
  }

  const { searchParams } = new URL(request.url);
  const batasMentah = Number(searchParams.get("batas") ?? "30");
  const batas = Number.isFinite(batasMentah)
    ? Math.min(Math.max(Math.trunc(batasMentah), 1), BATAS_MAKS)
    : 30;
  const setelah = searchParams.get("setelah");
  const acuanSetelah = setelah ? new Date(setelah) : null;
  const modePolling = acuanSetelah && !Number.isNaN(acuanSetelah.getTime());
  const belumKedaluwarsa = {
    OR: [{ disappearAt: null }, { disappearAt: { gt: new Date() } }],
  };

  // Polling: pesan baru setelah cursor. Paging awal: N pesan terbaru.
  const selectPesan = {
    id: true,
    isi: true,
    nonce: true,
    algoritma: true,
    status: true,
    tanggal: true,
    disappearAt: true,
    versiKunci: true,
    diubahAt: true,
    pengirimId: true,
    pengirim: {
      select: { id: true, namaLengkap: true, username: true },
    },
  } satisfies Prisma.PesanSelect;

  const pesan = modePolling
    ? await prisma.pesan.findMany({
        where: {
          percakapanId,
          tanggal: { gt: acuanSetelah as Date },
          ...belumKedaluwarsa,
        },
        orderBy: { tanggal: "asc" },
        take: BATAS_MAKS,
        select: selectPesan,
      })
    : (
        await prisma.pesan.findMany({
          where: { percakapanId, ...belumKedaluwarsa },
          orderBy: { tanggal: "desc" },
          take: batas,
          select: selectPesan,
        })
      ).reverse();

  // Tandai dibaca (hemat transaksi): saat polling, transaksi penanda-baca hanya
  // dijalankan bila benar-benar ada pesan lawan TERKIRIM di batch; buka room
  // (non-polling) selalu menandai penuh — resi pengirim tetap akurat.
  const perluTandai = modePolling
    ? pesan.some(
        (p) => p.pengirimId !== user.id && p.status === "TERKIRIM",
      )
    : true;
  if (perluTandai) {
    const sekarang = new Date();
    await prisma.$transaction([
      prisma.pesan.updateMany({
        where: {
          percakapanId,
          pengirimId: { not: user.id },
          status: "TERKIRIM",
        },
        data: { status: "DIBACA" },
      }),
      prisma.anggotaPercakapan.update({
        where: { percakapanId_userId: { percakapanId, userId: user.id } },
        data: { terakhirDibacaAt: sekarang },
      }),
    ]);
  }

  return NextResponse.json({ pesan });
}

/** PATCH /api/pesan/[percakapanId] — edit isi pesan sendiri (jendela 15 menit). */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ percakapanId: string }> },
) {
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

  const { percakapanId } = await params;
  const anggota = await prisma.anggotaPercakapan.findUnique({
    where: { percakapanId_userId: { percakapanId, userId: user.id } },
  });
  if (!anggota) {
    return NextResponse.json(
      { error: "Percakapan tidak ditemukan." },
      { status: 404 },
    );
  }

  const body = (await request.json()) as {
    pesanId: string;
    isi?: string;
    enkripsiCiphertext?: string;
    enkripsiNonce?: string;
    enkripsiAlgoritma?: "NONE" | "AES_GCM";
  };

  const pesan = await prisma.pesan.findUnique({
    where: { id: body.pesanId },
  });
  if (!pesan || pesan.percakapanId !== percakapanId) {
    return NextResponse.json(
      { error: "Pesan tidak ditemukan." },
      { status: 404 },
    );
  }
  if (pesan.pengirimId !== user.id) {
    return NextResponse.json(
      { error: "Hanya pengirim yang dapat mengedit pesan ini." },
      { status: 403 },
    );
  }
  if (pesan.status === "DIHAPUS") {
    return NextResponse.json(
      { error: "Pesan sudah dihapus." },
      { status: 400 },
    );
  }

  const batasEdit = new Date(pesan.tanggal.getTime() + BATAS_EDIT_MENIT * 60_000);
  if (new Date() > batasEdit) {
    return NextResponse.json(
      { error: "Pesan tidak dapat diedit setelah 15 menit." },
      { status: 400 },
    );
  }

  const isi = body.isi?.trim() ?? "";
  const ciphertext = body.enkripsiCiphertext?.trim() ?? "";
  const nonce = body.enkripsiNonce?.trim() ?? "";
  const algoritma = body.enkripsiAlgoritma ?? AlgoritmaEnkripsi.NONE;

  if (!isi && !ciphertext) {
    return NextResponse.json(
      { error: "Isi pesan tidak boleh kosong." },
      { status: 400 },
    );
  }

  const diperbarui = await prisma.pesan.update({
    where: { id: body.pesanId },
    data: {
      isi: ciphertext || isi,
      nonce: nonce || null,
      algoritma,
      diubahAt: new Date(),
      diubahOlehId: user.id,
    },
    include: {
      pengirim: { select: { id: true, namaLengkap: true, username: true } },
    },
  });

  return NextResponse.json({ ok: true, pesan: diperbarui });
}

/** DELETE /api/pesan/[percakapanId] — soft delete pesan sendiri. */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ percakapanId: string }> },
) {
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

  const { percakapanId } = await params;
  const { searchParams } = new URL(request.url);
  const pesanId = searchParams.get("pesanId");

  if (!pesanId) {
    return NextResponse.json(
      { error: "ID pesan wajib disertakan." },
      { status: 400 },
    );
  }

  const anggota = await prisma.anggotaPercakapan.findUnique({
    where: { percakapanId_userId: { percakapanId, userId: user.id } },
  });
  if (!anggota) {
    return NextResponse.json(
      { error: "Percakapan tidak ditemukan." },
      { status: 404 },
    );
  }

  const pesan = await prisma.pesan.findUnique({
    where: { id: pesanId },
  });
  if (!pesan || pesan.percakapanId !== percakapanId) {
    return NextResponse.json(
      { error: "Pesan tidak ditemukan." },
      { status: 404 },
    );
  }
  if (pesan.pengirimId !== user.id) {
    return NextResponse.json(
      { error: "Hanya pengirim yang dapat menghapus pesan ini." },
      { status: 403 },
    );
  }

  await prisma.pesan.update({
    where: { id: pesanId },
    data: { status: "DIHAPUS", diubahAt: new Date(), diubahOlehId: user.id },
  });

  return NextResponse.json({ ok: true });
}
