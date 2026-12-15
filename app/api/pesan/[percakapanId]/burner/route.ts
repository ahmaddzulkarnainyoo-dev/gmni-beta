import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";

type Body = {
  modeBurner?: boolean;
  ttlAt?: string | null; // ISO string
};

/** POST /api/pesan/[percakapanId]/burner — atur mode burner room.
 * Hanya anggota room yang bisa mengubah.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ percakapanId: string }> },
) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Harus masuk." }, { status: 401 });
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

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Permintaan pengaturan Burner tidak valid." }, { status: 400 });
  }
  if (
    (body.modeBurner !== undefined && typeof body.modeBurner !== "boolean") ||
    (body.ttlAt !== undefined && body.ttlAt !== null && typeof body.ttlAt !== "string")
  ) {
    return NextResponse.json({ error: "Format pengaturan Burner tidak valid." }, { status: 400 });
  }
  const ttlAt = body.ttlAt ? new Date(body.ttlAt) : null;
  if (body.modeBurner && (!ttlAt || Number.isNaN(ttlAt.getTime()) || ttlAt <= new Date())) {
    return NextResponse.json(
      { error: "Pilih waktu kedaluwarsa di masa depan untuk mengaktifkan Burner." },
      { status: 400 },
    );
  }

  const diperbarui = await prisma.percakapan.update({
    where: { id: percakapanId },
    data: {
      ...(body.modeBurner !== undefined && { modeBurner: body.modeBurner }),
      ...(body.ttlAt !== undefined && { ttlAt }),
      burnAfterRead: false,
    },
    select: {
      id: true,
      modeBurner: true,
      ttlAt: true,
      burnAfterRead: true,
    },
  });

  return NextResponse.json({ ok: true, percakapan: diperbarui });
}
