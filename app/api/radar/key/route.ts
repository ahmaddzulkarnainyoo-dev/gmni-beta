import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRadarAccess } from "@/lib/radar-access";
import {
  enkripsiApiKey,
  PROVIDER_AI_RADAR,
  providerAiValid,
  radarEncryptionReady,
  ujiKoneksiAi,
} from "@/lib/ai-keys";
import { pesanRadar } from "@/lib/radar-errors";
import { lewatRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

function balasanAkses(status: number) {
  return NextResponse.json(
    { error: status === 401 ? "Sesi tidak aktif." : "Tidak memiliki izin Radar." },
    { status },
  );
}

export async function GET() {
  const access = await getRadarAccess();
  if (!access.user) return balasanAkses(access.status);
  const key = await prisma.aiApiKey.findUnique({
    where: { userId: access.user.id },
    select: { provider: true, model: true, updatedAt: true },
  });
  return NextResponse.json({
    hasKey: Boolean(key),
    encryptionReady: radarEncryptionReady(),
    provider: key?.provider ?? null,
    model: key?.model ?? null,
    updatedAt: key?.updatedAt.toISOString() ?? null,
    providers: Object.entries(PROVIDER_AI_RADAR).map(([id, value]) => ({
      id,
      ...value,
    })),
  });
}

export async function POST(request: Request) {
  const access = await getRadarAccess();
  if (!access.user) return balasanAkses(access.status);
  if (!radarEncryptionReady()) {
    return NextResponse.json(
      { error: "Pengaturan keamanan Radar belum disiapkan oleh pengelola situs. Coba lagi setelah konfigurasi server selesai." },
      { status: 503 },
    );
  }
  if (!lewatRateLimit(`radar-key:${access.user.id}`, 4, 60_000)) {
    return NextResponse.json({ error: "Terlalu banyak uji key. Coba lagi sebentar." }, { status: 429 });
  }

  try {
    let body: {
      provider?: unknown;
      model?: unknown;
      apiKey?: unknown;
    };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return NextResponse.json({ error: "Form pengaturan tidak terbaca. Muat ulang halaman dan coba lagi." }, { status: 400 });
    }
    const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
    const model = typeof body.model === "string" ? body.model.trim() : "";
    if (!providerAiValid(body.provider)) {
      return NextResponse.json({ error: "Pilih salah satu penyedia AI dari daftar." }, { status: 400 });
    }
    if (!apiKey) {
      return NextResponse.json({ error: "API key belum diisi. Ikuti panduan penyedia, lalu tempel key di kolom ini." }, { status: 400 });
    }
    if (apiKey.length > 500) {
      return NextResponse.json({ error: "Isi API key terlalu panjang. Salin ulang key dari halaman penyedia; jangan sertakan label atau tanda kutip." }, { status: 400 });
    }
    if (!model) {
      return NextResponse.json({ error: "Nama model belum diisi. Jika belum tahu, gunakan nama model bawaan yang sudah terisi." }, { status: 400 });
    }
    if (!/^[a-zA-Z0-9._:/-]{1,120}$/.test(model)) {
      return NextResponse.json({ error: "Format nama model tidak sesuai. Hapus spasi dan gunakan nama model bawaan yang disarankan." }, { status: 400 });
    }

    const encryptedKey = enkripsiApiKey(apiKey);
    try {
      await ujiKoneksiAi(body.provider, model, apiKey);
    } catch (error) {
      const code = error instanceof Error ? error.message : "AI_UNAVAILABLE";
      return NextResponse.json({ error: pesanRadar(code) }, { status: 422 });
    }
    await prisma.aiApiKey.upsert({
      where: { userId: access.user.id },
      update: { encryptedKey, provider: body.provider, model },
      create: { userId: access.user.id, encryptedKey, provider: body.provider, model },
    });
    return NextResponse.json({ ok: true, hasKey: true, provider: body.provider, model });
  } catch (error) {
    console.error("[radar/key] Gagal menyimpan konfigurasi:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Pengaturan AI gagal disimpan. Periksa konfigurasi server." }, { status: 500 });
  }
}

export async function DELETE() {
  const access = await getRadarAccess();
  if (!access.user) return balasanAkses(access.status);
  await prisma.aiApiKey.deleteMany({ where: { userId: access.user.id } });
  return NextResponse.json({ ok: true, hasKey: false });
}
