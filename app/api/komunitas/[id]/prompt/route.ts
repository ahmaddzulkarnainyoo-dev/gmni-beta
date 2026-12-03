import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { lewatRateLimit } from "@/lib/rate-limit";

function adalahObjek(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Masuk sebagai kader aktif terlebih dahulu." }, { status: 401 });
  }
  const { id } = await params;
  const ruang = await prisma.ruangKomunitas.findUnique({
    where: { id },
    select: { id: true, aktif: true, moderatorId: true },
  });
  if (!ruang || !ruang.aktif) {
    return NextResponse.json({ error: "Ruang komunitas tidak ditemukan atau sedang ditutup." }, { status: 404 });
  }
  if (ruang.moderatorId !== user.id && !user.permissions.includes("komunitas.kelola")) {
    return NextResponse.json({ error: "Hanya moderator ruang yang dapat menerbitkan prompt." }, { status: 403 });
  }

  let isiPermintaan: unknown;
  try {
    isiPermintaan = await request.json();
  } catch {
    return NextResponse.json({ error: "Isi permintaan tidak valid." }, { status: 400 });
  }
  if (!adalahObjek(isiPermintaan) || typeof isiPermintaan.pertanyaan !== "string") {
    return NextResponse.json({ error: "Pertanyaan prompt tidak valid." }, { status: 400 });
  }
  const pertanyaan = isiPermintaan.pertanyaan.trim();
  if (pertanyaan.length < 8 || pertanyaan.length > 240) {
    return NextResponse.json({ error: "Pertanyaan prompt harus 8–240 karakter." }, { status: 400 });
  }
  const sekarang = new Date();
  const promptAktif = await prisma.promptKomunitas.findFirst({
    where: { ruangId: id, tutupAt: { gt: sekarang } },
    select: { id: true },
  });
  if (promptAktif) {
    return NextResponse.json({ error: "Prompt pekan ini masih aktif." }, { status: 409 });
  }
  if (!(await lewatRateLimit(`komunitas-prompt-buat:${id}`, 1, 7 * 24 * 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Ruang ini sudah menerbitkan prompt dalam 7 hari terakhir." }, { status: 429 });
  }

  try {
    const prompt = await prisma.$transaction(async (tx) => {
      const dibuat = await tx.promptKomunitas.create({
        data: {
          ruangId: id,
          pertanyaan,
          tutupAt: new Date(sekarang.getTime() + 7 * 24 * 60 * 60 * 1000),
          dibuatOlehId: user.id,
        },
        select: { id: true },
      });
      await tx.auditLog.create({
        data: {
          aktorId: user.id,
          aksi: "komunitas.prompt.create",
          entitasTipe: "PromptKomunitas",
          entitasId: dibuat.id,
          dataSesudah: { ruangId: id, pertanyaan, tutupAt: new Date(sekarang.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString() },
        },
      });
      return dibuat;
    });
    return NextResponse.json({ ok: true, id: prompt.id }, { status: 201 });
  } catch (error) {
    console.error("[komunitas/prompt] Gagal menerbitkan prompt:", error);
    return NextResponse.json({ error: "Gagal menerbitkan prompt komunitas." }, { status: 500 });
  }
}
