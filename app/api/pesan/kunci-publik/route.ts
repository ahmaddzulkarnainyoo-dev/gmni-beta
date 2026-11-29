import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSessionUser } from "@/lib/session";

type Body = {
  /** base64 SPKI kunci publik RSA (dihasilkan di browser via Web Crypto API) */
  publikKunciEnkripsi: string;
};

/** POST /api/pesan/kunci-publik — unggah kunci publik RSA milik pengguna
 * untuk E2EE. Simpan ke User.publikKunciEnkripsi. */
export async function POST(request: Request) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Harus masuk terlebih dahulu." },
      { status: 401 },
    );
  }

  const body = (await request.json()) as Body;
  const kunci = body.publikKunciEnkripsi?.trim();
  if (!kunci) {
    return NextResponse.json(
      { error: "Kunci publik wajib disertakan." },
      { status: 400 },
    );
  }

  // Validasi dasar: harus bisa di-import sebagai SPKI RSA-OAEP
  try {
    const spki = Uint8Array.from(atob(kunci), (c) => c.charCodeAt(0));
    await crypto.subtle.importKey(
      "spki",
      spki.buffer as ArrayBuffer,
      { name: "RSA-OAEP", hash: "SHA-256" },
      true,
      ["encrypt"],
    );
  } catch {
    return NextResponse.json(
      { error: "Format kunci publik tidak valid." },
      { status: 400 },
    );
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { publikKunciEnkripsi: kunci },
  });

  return NextResponse.json({ ok: true });
}