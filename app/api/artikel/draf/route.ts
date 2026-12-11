import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { mdKeHtml } from "@/lib/markdown";
import { urlGambarValid } from "@/lib/image-url";
import type { VisibilitasPenulis } from "@prisma/client";

const VISIBILITAS: VisibilitasPenulis[] = ["ASLI", "SAMARAN", "REDAKSI"];

function htmlAman(konten: string): string {
  try { return mdKeHtml(konten); } catch { return konten; }
}

/** Autosave draft parsial. Endpoint ini tidak pernah mengubah status menjadi submit/terbit. */
export async function POST(request: Request) {
  const user = await getActiveSessionUser();
  if (!user) return NextResponse.json({ error: "Harus masuk terlebih dahulu." }, { status: 401 });
  if (!user.permissions.includes("artikel.buat")) return NextResponse.json({ error: "Tidak punya izin menulis artikel." }, { status: 403 });

  try {
    const body = (await request.json()) as {
      id?: string;
      judul?: string;
      ringkasan?: string;
      konten?: string;
      gambarUtama?: string | null;
      kategoriId?: string;
      tagIds?: string[];
      visibilitasPenulis?: VisibilitasPenulis;
      namaTampilanKustom?: string | null;
    };
    const judul = body.judul?.trim() || "Draf tanpa judul";
    const konten = body.konten?.trim() ?? "";
    const gambarUtama = typeof body.gambarUtama === "string" ? body.gambarUtama.trim().slice(0, 2000) : body.gambarUtama === null ? null : undefined;
    if (gambarUtama && !urlGambarValid(gambarUtama)) return NextResponse.json({ error: "URL gambar utama tidak valid." }, { status: 400 });
    const kategoriId = body.kategoriId?.trim() ?? "";
    if (!kategoriId) return NextResponse.json({ error: "Kategori wajib dipilih sebelum autosave server." }, { status: 400 });
    if (!await prisma.kategori.findUnique({ where: { id: kategoriId }, select: { id: true } })) return NextResponse.json({ error: "Kategori tidak ditemukan." }, { status: 400 });

    const visibilitas = VISIBILITAS.includes(body.visibilitasPenulis as VisibilitasPenulis) ? body.visibilitasPenulis! : "ASLI";
    if (visibilitas === "SAMARAN" && !body.namaTampilanKustom?.trim()) return NextResponse.json({ error: "Nama samaran wajib diisi." }, { status: 400 });
    const tagIds = Array.isArray(body.tagIds) ? [...new Set(body.tagIds.filter((tagId): tagId is string => typeof tagId === "string"))].slice(0, 5) : [];
    const nilai = {
      judul,
      ringkasan: body.ringkasan?.trim() || null,
      konten: htmlAman(konten),
      ...(gambarUtama !== undefined ? { gambarUtama } : {}),
      kategoriId,
      visibilitasPenulis: visibilitas,
      namaTampilanKustom: visibilitas === "SAMARAN" ? body.namaTampilanKustom!.trim() : null,
      dikecualikanDariLeaderboard: visibilitas !== "ASLI",
    };

    if (body.id) {
      const artikel = await prisma.artikel.findUnique({ where: { id: body.id }, select: { id: true, penulisId: true, status: true } });
      if (!artikel) return NextResponse.json({ error: "Draf tidak ditemukan." }, { status: 404 });
      if (artikel.penulisId !== user.id && !user.permissions.includes("artikel.edit_semua")) return NextResponse.json({ error: "Tidak berhak mengubah draf ini." }, { status: 403 });
      if (!user.permissions.includes("artikel.edit_semua") && !["DRAFT", "DIMINTA_REVISI"].includes(artikel.status)) return NextResponse.json({ error: "Draf sudah berada di tangan redaksi." }, { status: 400 });
      const diperbarui = await prisma.artikel.update({ where: { id: artikel.id }, data: nilai });
      await prisma.artikelTag.deleteMany({ where: { artikelId: artikel.id } });
      if (tagIds.length) await prisma.artikelTag.createMany({ data: tagIds.map((tagId) => ({ artikelId: artikel.id, tagId })) });
      return NextResponse.json({ ok: true, id: diperbarui.id, disimpanAt: diperbarui.updatedAt.toISOString() });
    }

    const dibuat = await prisma.artikel.create({ data: { ...nilai, slug: `draf-${user.id}-${Date.now()}`, penulisId: user.id, status: "DRAFT", tags: { create: tagIds.map((tagId) => ({ tagId })) } } });
    return NextResponse.json({ ok: true, id: dibuat.id, disimpanAt: dibuat.updatedAt.toISOString() });
  } catch (error) {
    console.error("[artikel/draf] Gagal autosave:", error);
    return NextResponse.json({ error: "Autosave draft gagal." }, { status: 500 });
  }
}
