import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";
import { requireRole } from "@/lib/session";

/** GET /api/pesan/audit — audit log akses data pesan (hanya Super Admin). */
export async function GET() {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Harus masuk." }, { status: 401 });
  }
  if (!user.roleNama || user.roleNama !== "Super Admin") {
    return NextResponse.json({ error: "Akses dibatasi Super Admin." }, { status: 403 });
  }

  const logs = await prisma.auditLogPesan.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      user: { select: { id: true, namaLengkap: true, username: true } },
    },
  });

  return NextResponse.json({ logs });
}

/** POST /api/pesan/audit — catat aksi admin (dipakai internal). */
export async function POST(request: Request) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Harus masuk." }, { status: 401 });
  }

  const body = (await request.json()) as {
    aksi: string;
    targetId?: string;
    detail?: string;
  };

  await prisma.auditLogPesan.create({
    data: {
      userId: user.id,
      aksi: body.aksi,
      targetId: body.targetId ?? null,
      detail: body.detail ?? null,
    },
  });

  return NextResponse.json({ ok: true });
}