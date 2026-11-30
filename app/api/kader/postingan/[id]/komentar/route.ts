import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { lewatRateLimit } from "@/lib/rate-limit";

const PILIH_KOMENTAR = {
  id: true,
  isi: true,
  createdAt: true,
  penulis: { select: { username: true, namaLengkap: true, fotoProfil: true } },
} as const;

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const komentar = await prisma.komentarPostingan.findMany({
    where: { postinganId: id, status: "TAMPIL", postingan: { status: "TERBIT" }, penulis: { statusAkun: "AKTIF", profilTersembunyi: false } },
    orderBy: { createdAt: "asc" },
    take: 100,
    select: PILIH_KOMENTAR,
  });
  return NextResponse.json({ ok: true, komentar });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getActiveSessionUser();
  if (!user) return NextResponse.json({ error: "Masuk sebagai kader untuk berkomentar." }, { status: 401 });
  if (!user.permissions.includes("artikel.buat")) return NextResponse.json({ error: "Akun Anda belum dapat berkomentar." }, { status: 403 });
  if (!lewatRateLimit(`komentar-postingan:${user.id}`, 20, 60 * 60 * 1000)) return NextResponse.json({ error: "Terlalu banyak komentar. Coba lagi nanti." }, { status: 429 });
  const { id } = await params;
  const postingan = await prisma.postinganKader.findFirst({ where: { id, status: "TERBIT" }, select: { id: true } });
  if (!postingan) return NextResponse.json({ error: "Postingan tidak ditemukan." }, { status: 404 });
  let body: { isi?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Isi permintaan tidak valid." }, { status: 400 }); }
  const isi = body.isi?.trim() ?? "";
  if (isi.length < 3) return NextResponse.json({ error: "Komentar minimal 3 karakter." }, { status: 400 });
  if (isi.length > 1500) return NextResponse.json({ error: "Komentar maksimal 1.500 karakter." }, { status: 400 });
  const komentar = await prisma.komentarPostingan.create({ data: { postinganId: id, penulisId: user.id, isi }, select: PILIH_KOMENTAR });
  return NextResponse.json({ ok: true, komentar }, { status: 201 });
}
