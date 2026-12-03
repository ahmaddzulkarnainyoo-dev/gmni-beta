import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { lewatRateLimit } from "@/lib/rate-limit";
import { simpanNotifikasiInteraksi } from "@/lib/notifikasi-interaksi";
import { ambilIdKaderTerblokir, apakahSalingDiblokir } from "@/lib/blokir";

const PILIH_KOMENTAR = {
  id: true,
  isi: true,
  createdAt: true,
  penulis: { select: { username: true, namaLengkap: true, fotoProfil: true } },
} as const;

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getActiveSessionUser();
  const idTerblokir = user ? await ambilIdKaderTerblokir(user.id) : [];
  const postingan = await prisma.postinganKader.findFirst({
    where: { id, status: "TERBIT" },
    select: { penulisId: true },
  });
  if (!postingan) return NextResponse.json({ error: "Postingan tidak ditemukan." }, { status: 404 });
  if (user && await apakahSalingDiblokir(user.id, postingan.penulisId)) {
    return NextResponse.json({ error: "Postingan tidak tersedia." }, { status: 404 });
  }
  const komentar = await prisma.komentarPostingan.findMany({
    where: {
      postinganId: id,
      parentId: null,
      status: "TAMPIL",
      postingan: { status: "TERBIT" },
      penulis: { statusAkun: "AKTIF", profilTersembunyi: false, id: { notIn: idTerblokir } },
    },
    orderBy: { createdAt: "asc" },
    take: 100,
    select: {
      ...PILIH_KOMENTAR,
      balasan: {
        where: {
          status: "TAMPIL",
          penulis: { statusAkun: "AKTIF", profilTersembunyi: false, id: { notIn: idTerblokir } },
        },
        orderBy: { createdAt: "asc" },
        take: 20,
        select: PILIH_KOMENTAR,
      },
    },
  });
  return NextResponse.json({ ok: true, komentar });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getActiveSessionUser();
  if (!user) return NextResponse.json({ error: "Masuk sebagai kader untuk berkomentar." }, { status: 401 });
  if (!user.permissions.includes("artikel.buat")) return NextResponse.json({ error: "Akun Anda belum dapat berkomentar." }, { status: 403 });
  if (!lewatRateLimit(`komentar-postingan:${user.id}`, 20, 60 * 60 * 1000)) return NextResponse.json({ error: "Terlalu banyak komentar. Coba lagi nanti." }, { status: 429 });
  const { id } = await params;
  const postingan = await prisma.postinganKader.findFirst({
    where: { id, status: "TERBIT" },
    select: { id: true, penulis: { select: { id: true } } },
  });
  if (!postingan) return NextResponse.json({ error: "Postingan tidak ditemukan." }, { status: 404 });
  if (await apakahSalingDiblokir(user.id, postingan.penulis.id)) {
    return NextResponse.json({ error: "Interaksi dibatasi oleh pengaturan blokir." }, { status: 403 });
  }
  let body: { isi?: unknown; parentId?: unknown };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Isi permintaan tidak valid." }, { status: 400 });
    }
    body = parsed as { isi?: unknown; parentId?: unknown };
  } catch {
    return NextResponse.json({ error: "Isi permintaan tidak valid." }, { status: 400 });
  }
  if (typeof body.isi !== "string") return NextResponse.json({ error: "Isi komentar wajib diisi." }, { status: 400 });
  if (body.parentId !== undefined && body.parentId !== null && typeof body.parentId !== "string") {
    return NextResponse.json({ error: "Balasan tidak valid." }, { status: 400 });
  }
  const isi = body.isi.trim();
  const parentId = typeof body.parentId === "string" ? body.parentId.trim() : null;
  if (parentId !== null && (parentId.length === 0 || parentId.length > 100)) {
    return NextResponse.json({ error: "Balasan tidak valid." }, { status: 400 });
  }
  if (isi.length < 3) return NextResponse.json({ error: "Komentar minimal 3 karakter." }, { status: 400 });
  if (isi.length > 1500) return NextResponse.json({ error: "Komentar maksimal 1.500 karakter." }, { status: 400 });
  const parent = parentId
    ? await prisma.komentarPostingan.findFirst({
        where: {
          id: parentId,
          postinganId: id,
          parentId: null,
          status: "TAMPIL",
          penulis: { statusAkun: "AKTIF", profilTersembunyi: false },
        },
        select: { id: true, penulisId: true },
      })
    : null;
  if (parentId && !parent) return NextResponse.json({ error: "Komentar yang dibalas tidak tersedia." }, { status: 404 });
  if (parent && await apakahSalingDiblokir(user.id, parent.penulisId)) {
    return NextResponse.json({ error: "Interaksi dibatasi oleh pengaturan blokir." }, { status: 403 });
  }
  const komentar = await prisma.komentarPostingan.create({
    data: { postinganId: id, penulisId: user.id, isi, parentId },
    select: PILIH_KOMENTAR,
  });
  const penerimaNotifikasi = new Set(
    [postingan.penulis.id, parent?.penulisId].filter((penerimaId): penerimaId is string => Boolean(penerimaId && penerimaId !== user.id)),
  );
  if (penerimaNotifikasi.size > 0) {
    try {
      await Promise.all([...penerimaNotifikasi].map((userId) =>
        simpanNotifikasiInteraksi({
          id: `interaksi-komentar-${komentar.id}-${userId}`,
          userId,
          judul: parent ? "Balasan baru di percakapan" : "Komentar baru di suara kadermu",
          isi: `${user.name} ${parent ? "membalas percakapan" : "memberi komentar pada postinganmu"}.`,
          tautan: `/dasbor/feed#post-${id}`,
        }),
      ));
    } catch (error) {
      console.error("[komentar-postingan] Gagal membuat notifikasi interaksi:", error);
    }
  }
  return NextResponse.json({ ok: true, komentar: { ...komentar, balasan: [] } }, { status: 201 });
}
