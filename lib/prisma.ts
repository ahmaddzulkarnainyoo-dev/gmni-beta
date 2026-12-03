import { PrismaClient } from "@prisma/client";

/**
 * Singleton PrismaClient — mencegah kelebihan koneksi saat hot-reload di dev.
 * Dipakai seluruh aplikasi (server components, route handlers, seed).
 */
const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

function resolveRuntimeDatabaseUrl(databaseUrl: string | undefined) {
  if (!databaseUrl || process.env.VERCEL !== "1") return databaseUrl;

  let url: URL;
  try {
    url = new URL(databaseUrl);
  } catch {
    throw new Error("[prisma] DATABASE_URL harus berupa URL yang valid di Vercel.");
  }

  if (
    !url.hostname.endsWith(".pooler.supabase.com") ||
    (url.port !== "5432" && url.port !== "6543")
  ) {
    return databaseUrl;
  }

  if (url.port === "5432") url.port = "6543";
  url.searchParams.set("pgbouncer", "true");
  url.searchParams.set("connection_limit", "3");
  const runtimeUrl = url.toString();
  if (runtimeUrl !== databaseUrl) {
    console.warn(
      "[prisma] Supabase Transaction Pooler aktif di Vercel (connection_limit=3).",
    );
  }
  return runtimeUrl;
}

const runtimeDatabaseUrl = resolveRuntimeDatabaseUrl(process.env.DATABASE_URL);
const prismaOptions = runtimeDatabaseUrl
  ? { datasources: { db: { url: runtimeDatabaseUrl } } }
  : undefined;

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient(prismaOptions);

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

/**
 * Retry koneksi database ke Supabase pooler dengan exponential backoff.
 * Pooler kadang intermiten (timeout / EMAXCONN), sehingga satu gagal koneksi
 * tidak langsung dianggap database mati — coba ulang beberapa kali sebelum
 * menyerah agar autentikasi dan route API tetap resilient.
 *
 * @param attempts Maksimal percobaan ulang (default 3).
 * @param delayMs  Jeda awal antara percobaan dalam ms (default 1000).
 * @returns true bila koneksi berhasil, false bila semua percobaan gagal.
 */
export async function ensureDbConnection(
  attempts: number = 3,
  delayMs: number = 1000,
): Promise<boolean> {
  let lastError: unknown = null;
  for (let i = 1; i <= attempts; i += 1) {
    try {
      await prisma.$connect();
      return true;
    } catch (e) {
      lastError = e;
      console.error(
        `[prisma] Koneksi database percobaan ${i}/${attempts} gagal:`,
        e instanceof Error ? e.message : e,
      );
      if (i < attempts) {
        await new Promise((resolve) => setTimeout(resolve, delayMs * i));
      }
    }
  }
  console.error(
    `[prisma] Semua ${attempts} percobaan koneksi database gagal.`,
    lastError instanceof Error ? lastError.message : lastError,
  );
  return false;
}