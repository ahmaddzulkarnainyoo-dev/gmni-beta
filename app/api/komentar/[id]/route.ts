import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";

/**
 * PATCH /api/komentar/[id] — edit komentar milik sendiri (hasil: kader login).
 * Bat waktu edit: 15 menit setelah komentar dibuat.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getActiveSessionUser();
    if (!user?.id) {
      return NextResponse.json({ error: "Harus login untuk mengedit komentar." }, { status: 401 });
    }

    const { id } = await params;
    const komentar = await prisma.komentar.findUnique({ where: { id } });
    if (!komentar) {
      return NextResponse.json({ error: "Komentar tidak ditemukan." }, { status: 404 });
    }

    // Hanya pemilik komentar (kader login) yang boleh edit.
    if (!komentar.penulisId || komentar.penulisId !== user.id) {
      return NextResponse.json(
        { error: "Anda tidak boleh mengedit komentar ini." },
        { status: 403 },
      );
    }

    // Bat waktu 15 menit setelah pembuatan.
    const batasEdit = new Date(komentar.tanggal.getTime() + 15 * 60_000);
    if (new Date() > batasEdit) {
      return NextResponse.json(
        { error: "Waktu edit komentar sudah lewat (maks 15 menit)." },
        { status: 403 },
      );
    }

    const body = (await request.json()) as { isi?: string };
    const isi = body.isi?.trim();
    if (!isi || isi.length < 3) {
      return NextResponse.json({ error: "Isi komentar minimal 3 karakter." }, { status: 400 });
    }
    if (isi.length > 1500) {
      return NextResponse.json({ error: "Komentar maksimal 1.500 karakter." }, { status: 400 });
    }

    const updated = await prisma.komentar.update({
      where: { id },
      data: { isi },
    });

    return NextResponse.json({ ok: true, id: updated.id, isi: updated.isi });
  } catch (error) {
    console.error("[komentar] Gagal mengedit:", error);
    return NextResponse.json({ error: "Gagal mengedit komentar." }, { status: 500 });
  }
}