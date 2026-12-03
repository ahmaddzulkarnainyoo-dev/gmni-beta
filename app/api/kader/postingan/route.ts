import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { catatAktivitas, evaluasiBadgeKader, perbaruiStreak } from "@/lib/gamifikasi";
import { lewatRateLimit } from "@/lib/rate-limit";
import { ambilIdKaderTerblokir } from "@/lib/blokir";

const PILIH_POSTINGAN = {
  id: true,
  isi: true,
  gambarUrl: true,
  createdAt: true,
  penulis: { select: { id: true, username: true, namaLengkap: true, fotoProfil: true, daerahAsal: true } },
  _count: { select: { reaksi: true, komentar: true } },
} as const;

export async function GET(request: Request) {
  try {
    const user = await getActiveSessionUser();
    const idTerblokir = user ? await ambilIdKaderTerblokir(user.id) : [];
    const url = new URL(request.url);
    const take = Math.min(Math.max(Number(url.searchParams.get("take") ?? 20), 1), 50);
    const posts = await prisma.postinganKader.findMany({
      where: {
        status: "TERBIT",
        penulis: {
          statusAkun: "AKTIF",
          OR: [{ profilTersembunyi: false }, ...(user ? [{ id: user.id }] : [])],
          id: { notIn: idTerblokir },
        },
      },
      orderBy: { createdAt: "desc" },
      take,
      select: PILIH_POSTINGAN,
    });
    const reaksiSaya = user
      ? await prisma.reaksiPostingan.findMany({ where: { userId: user.id, postinganId: { in: posts.map((p) => p.id) } }, select: { postinganId: true } })
      : [];
    const setReaksi = new Set(reaksiSaya.map((r) => r.postinganId));
    return NextResponse.json({ ok: true, posts: posts.map((p) => ({ ...p, reaksiSaya: setReaksi.has(p.id) })) });
  } catch (error) {
    console.error("[kader/postingan] Gagal memuat feed:", error);
    return NextResponse.json({ error: "Suara kader belum dapat dimuat. Coba lagi sebentar." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const user = await getActiveSessionUser();
  if (!user) return NextResponse.json({ error: "Masuk sebagai kader untuk membuat postingan." }, { status: 401 });
  if (!user.permissions.includes("artikel.buat")) return NextResponse.json({ error: "Akun Anda belum dapat membuat postingan." }, { status: 403 });
  if (!lewatRateLimit(`postingan-kader:${user.id}`, 10, 60 * 60 * 1000)) return NextResponse.json({ error: "Terlalu banyak postingan. Coba lagi nanti." }, { status: 429 });
  let body: { isi?: string; gambarUrl?: string | null };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Isi permintaan tidak valid." }, { status: 400 }); }
  const isi = body.isi?.trim() ?? "";
  if (isi.length < 3) return NextResponse.json({ error: "Postingan minimal 3 karakter." }, { status: 400 });
  if (isi.length > 1000) return NextResponse.json({ error: "Postingan maksimal 1.000 karakter." }, { status: 400 });
  let postingan;
  try {
    postingan = await prisma.postinganKader.create({
      data: { penulisId: user.id, isi, gambarUrl: body.gambarUrl?.trim() || null },
      select: PILIH_POSTINGAN,
    });
  } catch (error) {
    console.error("[kader/postingan] Gagal menerbitkan suara:", error);
    return NextResponse.json({ error: "Suara belum dapat diterbitkan. Periksa koneksi lalu coba lagi." }, { status: 503 });
  }
  void catatAktivitas(user.id, "AKTIF_HARIAN").then(() => perbaruiStreak(user.id)).then(() => evaluasiBadgeKader(user.id)).catch(() => undefined);
  return NextResponse.json({ ok: true, post: { ...postingan, reaksiSaya: false } }, { status: 201 });
}
