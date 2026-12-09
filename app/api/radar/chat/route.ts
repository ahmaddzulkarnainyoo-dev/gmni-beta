import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRadarAccess } from "@/lib/radar-access";
import { dekripsiApiKey, radarEncryptionReady } from "@/lib/ai-keys";
import { jawabanChatRadar } from "@/lib/ai-analyze";
import { pesanRadar } from "@/lib/radar-errors";
import { lewatRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 35;

function balasanAkses(status: number) {
  return NextResponse.json(
    { error: status === 401 ? "Sesi tidak aktif." : "Tidak memiliki izin Radar." },
    { status },
  );
}

export async function POST(request: Request) {
  const access = await getRadarAccess();
  if (!access.user) return balasanAkses(access.status);
  if (!radarEncryptionReady()) {
    return NextResponse.json(
      { error: "Pengaturan keamanan Radar belum disiapkan oleh pengelola situs." },
      { status: 503 },
    );
  }
  if (!lewatRateLimit(`radar-chat:${access.user.id}`, 12, 60_000)) {
    return NextResponse.json({ error: "Terlalu banyak pesan. Coba lagi sebentar." }, { status: 429 });
  }

  let body: { id?: unknown; message?: unknown };
  try {
    body = (await request.json()) as { id?: unknown; message?: unknown };
  } catch {
    return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }
  const id = typeof body.id === "string" ? body.id : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!id || !message || message.length > 1200) {
    return NextResponse.json({ error: "Pesan wajib diisi dan maksimal 1.200 karakter." }, { status: 400 });
  }

  const laporan = await prisma.radarLaporan.findFirst({
    where: { id, userId: access.user.id, status: "SELESAI" },
    include: {
      catatanBahasa: {
        orderBy: { createdAt: "asc" },
        select: {
          jenis: true,
          judul: true,
          kutipan: true,
          analisis: true,
          pembacaanAlternatif: true,
          saranVerifikasi: true,
        },
      },
      sumber: { where: { status: "BERHASIL" }, select: { id: true, url: true, judul: true, tanggal: true, ringkasan: true } },
      pola: { select: { jenis: true, judul: true, deskripsi: true, sumberIds: true } },
      chatSesi: { orderBy: { createdAt: "desc" }, take: 12, select: { role: true, pesan: true } },
    },
  });
  if (!laporan) return NextResponse.json({ error: "Laporan tidak ditemukan atau belum selesai." }, { status: 404 });

  const chatCount = await prisma.radarChatSesi.count({ where: { laporanId: id } });
  if (chatCount >= 40) {
    return NextResponse.json({ error: pesanRadar("RADAR_CHAT_PENUH") }, { status: 409 });
  }
  const key = await prisma.aiApiKey.findUnique({ where: { userId: access.user.id } });
  if (!key) return NextResponse.json({ error: pesanRadar("API_KEY_KOSONG") }, { status: 400 });

  try {
    const history = laporan.chatSesi.reverse();
    const answer = await jawabanChatRadar(
      key.provider,
      key.model,
      dekripsiApiKey(key.encryptedKey),
      {
        topik: laporan.topik,
        mode: laporan.mode,
        ringkasan: laporan.ringkasanAi,
        kajian: laporan.kajianSiapPakai,
        sumber: laporan.sumber,
        pola: laporan.pola,
        catatanBahasa: laporan.catatanBahasa,
      },
      message,
      history,
    );
    await prisma.$transaction(async (tx) => {
      await tx.radarChatSesi.createMany({
        data: [
          { laporanId: id, role: "USER", pesan: message },
          { laporanId: id, role: "ASSISTANT", pesan: answer },
        ],
      });
      const newest = await tx.radarChatSesi.findMany({
        where: { laporanId: id },
        orderBy: { createdAt: "desc" },
        take: 40,
        select: { id: true },
      });
      await tx.radarChatSesi.deleteMany({
        where: { laporanId: id, id: { notIn: newest.map((item) => item.id) } },
      });
    });
    return NextResponse.json({ answer });
  } catch (error) {
    const code = error instanceof Error ? error.message : "AI_UNAVAILABLE";
    return NextResponse.json({ error: pesanRadar(code) }, { status: 502 });
  }
}
