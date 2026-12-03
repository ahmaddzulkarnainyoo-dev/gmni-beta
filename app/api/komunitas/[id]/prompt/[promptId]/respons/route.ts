import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { lewatRateLimit } from "@/lib/rate-limit";

function adalahObjek(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; promptId: string }> },
) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Masuk sebagai kader aktif terlebih dahulu." }, { status: 401 });
  }
  if (!user.permissions.includes("artikel.buat")) {
    return NextResponse.json({ error: "Akun ini belum dapat menjawab prompt komunitas." }, { status: 403 });
  }

  let isiPermintaan: unknown;
  try {
    isiPermintaan = await request.json();
  } catch {
    return NextResponse.json({ error: "Isi permintaan tidak valid." }, { status: 400 });
  }
  if (!adalahObjek(isiPermintaan) || typeof isiPermintaan.isi !== "string") {
    return NextResponse.json({ error: "Respons prompt tidak valid." }, { status: 400 });
  }
  const isi = isiPermintaan.isi.trim();
  if (isi.length < 3 || isi.length > 1000) {
    return NextResponse.json({ error: "Respons harus 3–1.000 karakter." }, { status: 400 });
  }

  const { id, promptId } = await params;
  if (!(await lewatRateLimit(`komunitas-prompt-respons:${user.id}`, 20, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Terlalu banyak perubahan respons. Coba lagi nanti." }, { status: 429 });
  }
  const prompt = await prisma.promptKomunitas.findFirst({
    where: { id: promptId, ruangId: id },
    select: { id: true, tutupAt: true, ruang: { select: { aktif: true } } },
  });
  if (!prompt) {
    return NextResponse.json({ error: "Prompt tidak ditemukan di ruang ini." }, { status: 404 });
  }
  if (!prompt.ruang.aktif || prompt.tutupAt <= new Date()) {
    return NextResponse.json({ error: "Prompt sudah ditutup atau ruang sedang tidak aktif." }, { status: 409 });
  }

  const anggota = await prisma.keanggotaanRuang.findUnique({
    where: { ruangId_userId: { ruangId: id, userId: user.id } },
    select: { ruangId: true },
  });
  if (!anggota) {
    return NextResponse.json({ error: "Bergabung ke ruang ini sebelum menjawab prompt." }, { status: 403 });
  }

  try {
    const responsAda = await prisma.responsPromptKomunitas.findUnique({
      where: { promptId_userId: { promptId, userId: user.id } },
      select: { status: true },
    });
    if (responsAda?.status === "DISEMBUNYIKAN") {
      return NextResponse.json({ error: "Respons ini telah disembunyikan moderator." }, { status: 409 });
    }
    await prisma.responsPromptKomunitas.upsert({
      where: { promptId_userId: { promptId, userId: user.id } },
      create: { promptId, userId: user.id, isi },
      update: { isi },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[komunitas/prompt/respons] Gagal menyimpan respons:", error);
    return NextResponse.json({ error: "Gagal menyimpan respons." }, { status: 500 });
  }
}
