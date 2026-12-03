import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";

/**
 * PATCH /api/me/pengaturan — ubah preferensi akun sendiri.
 * Mendukung identitas profil, privasi, dan foto profil.
 */
export async function PATCH(request: Request) {
  const user = await requirePermission("profil.edit_sendiri");

  const body = (await request.json().catch(() => null)) as {
    namaLengkap?: unknown;
    bio?: unknown;
    daerahAsal?: unknown;
    cabangDpc?: unknown;
    komisariat?: unknown;
    profilTersembunyi?: unknown;
    fotoProfil?: unknown;
    fokusIsuIds?: unknown;
    fokusIsuPublik?: unknown;
    terimaDigestKomunitas?: unknown;
  } | null;
  if (!body) {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  const data: {
    namaLengkap?: string;
    bio?: string | null;
    daerahAsal?: string | null;
    cabangDpc?: string | null;
    komisariat?: string | null;
    profilTersembunyi?: boolean;
    fotoProfil?: string | null;
    fokusIsuPublik?: boolean;
    terimaDigestKomunitas?: boolean;
  } = {};
  let fokusIsuIds: string[] | undefined;

  const teks = (nilai: unknown, label: string, min: number, max: number) => {
    if (typeof nilai !== "string") throw new Error(`${label} tidak valid.`);
    const hasil = nilai.trim();
    if (hasil.length < min || hasil.length > max) throw new Error(`${label} harus ${min}–${max} karakter.`);
    return hasil;
  };
  try {
    if (body.namaLengkap !== undefined) data.namaLengkap = teks(body.namaLengkap, "Nama lengkap", 3, 100);
    if (body.bio !== undefined) data.bio = body.bio === null || body.bio === "" ? null : teks(body.bio, "Bio", 10, 1000);
    if (body.daerahAsal !== undefined) data.daerahAsal = body.daerahAsal === null || body.daerahAsal === "" ? null : teks(body.daerahAsal, "Daerah asal", 2, 100);
    if (body.cabangDpc !== undefined) data.cabangDpc = body.cabangDpc === null || body.cabangDpc === "" ? null : teks(body.cabangDpc, "DPC", 2, 100);
    if (body.komisariat !== undefined) data.komisariat = body.komisariat === null || body.komisariat === "" ? null : teks(body.komisariat, "Komisariat", 3, 120);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Profil tidak valid." }, { status: 400 });
  }

  if (body.fokusIsuIds !== undefined) {
    if (!Array.isArray(body.fokusIsuIds) || body.fokusIsuIds.length > 5) {
      return NextResponse.json({ error: "Pilih maksimal lima topik yang valid." }, { status: 400 });
    }
    const ids = body.fokusIsuIds.filter((id): id is string => typeof id === "string");
    if (
      ids.length !== body.fokusIsuIds.length ||
      ids.some((id) => !id.trim()) ||
      new Set(ids.map((id) => id.trim())).size !== ids.length
    ) {
      return NextResponse.json({ error: "Pilih maksimal lima topik yang valid." }, { status: 400 });
    }
    fokusIsuIds = ids.map((id) => id.trim());
    if (fokusIsuIds.length > 0) {
      const jumlahTagValid = await prisma.tag.count({
        where: { id: { in: fokusIsuIds } },
      });
      if (jumlahTagValid !== fokusIsuIds.length) {
        return NextResponse.json({ error: "Salah satu topik yang dipilih tidak tersedia." }, { status: 400 });
      }
    }
  }

  if (body.fokusIsuPublik !== undefined) {
    if (typeof body.fokusIsuPublik !== "boolean" || fokusIsuIds === undefined) {
      return NextResponse.json({ error: "Pengaturan tampilan topik tidak valid." }, { status: 400 });
    }
    data.fokusIsuPublik = body.fokusIsuPublik && fokusIsuIds.length > 0;
  } else if (fokusIsuIds?.length === 0) {
    data.fokusIsuPublik = false;
  }

  if (body.profilTersembunyi !== undefined) {
    if (typeof body.profilTersembunyi !== "boolean") {
      return NextResponse.json({ error: "Nilai pengaturan tidak valid." }, { status: 400 });
    }
    data.profilTersembunyi = body.profilTersembunyi;
  }

  if (body.terimaDigestKomunitas !== undefined) {
    if (typeof body.terimaDigestKomunitas !== "boolean") {
      return NextResponse.json({ error: "Preferensi digest komunitas tidak valid." }, { status: 400 });
    }
    data.terimaDigestKomunitas = body.terimaDigestKomunitas;
  }

  if (body.fotoProfil !== undefined) {
    if (body.fotoProfil === null) {
      data.fotoProfil = null;
    } else if (typeof body.fotoProfil === "string") {
      const url = body.fotoProfil.trim();
      let sah = false;
      try {
        const u = new URL(url);
        sah = (u.protocol === "https:" || u.protocol === "http:") && url.length <= 300;
      } catch {
        sah = false;
      }
      if (!sah) {
        return NextResponse.json(
          { error: "URL foto profil tidak valid (http/https, maks 300 karakter)." },
          { status: 400 },
        );
      }
      data.fotoProfil = url;
    } else {
      return NextResponse.json(
        { error: "URL foto profil tidak valid." },
        { status: 400 },
      );
    }
  }

  if (Object.keys(data).length === 0 && fokusIsuIds === undefined) {
    return NextResponse.json(
      { error: "Tidak ada pengaturan yang dikirim." },
      { status: 400 },
    );
  }

  const hasil = await prisma.user.update({
    where: { id: user.id },
    data: {
      ...data,
      ...(fokusIsuIds !== undefined
        ? {
            fokusIsu: {
              deleteMany: {},
              create: fokusIsuIds.map((tagId) => ({
                tag: { connect: { id: tagId } },
              })),
            },
          }
        : {}),
    },
    select: { namaLengkap: true, bio: true, daerahAsal: true, cabangDpc: true, komisariat: true },
  });

  return NextResponse.json({ ok: true, pengguna: hasil });
}
