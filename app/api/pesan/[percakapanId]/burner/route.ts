import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";

type Body = {
  modeBurner?: boolean;
  ttlAt?: string; // ISO string
  burnAfterRead?: boolean;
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

  const body = (await request.json()) as Body;

  const diperbarui = await prisma.percakapan.update({
    where: { id: percakapanId },
    data: {
      ...(body.modeBurner !== undefined && { modeBurner: body.modeBurner }),
      ...(body.ttlAt && { ttlAt: new Date(body.ttlAt) }),
      ...(body.burnAfterRead !== undefined && {
        burnAfterRead: body.burnAfterRead,
      }),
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