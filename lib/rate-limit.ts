import { Redis } from "@upstash/redis";

// ============================================================
// RATE LIMITER — Redis (serverless-safe) dengan fallback in-memory
// ============================================================

type Catatan = { mulai: number; jumlah: number };
const catatanLokal = new Map<string, Catatan>();

const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null;

async function ambilRedis(kunci: string): Promise<number | null> {
  if (!redis) return null;
  try {
    const nilai = await redis.get(kunci);
    return typeof nilai === "number" ? nilai : nilai ? Number(nilai) : null;
  } catch {
    return null;
  }
}

async function incrementRedis(kunci: string, jendelaMs: number): Promise<number> {
  if (!redis) {
    const sekarang = Date.now();
    const lama = catatanLokal.get(kunci);
    if (!lama || sekarang - lama.mulai >= jendelaMs) {
      catatanLokal.set(kunci, { mulai: sekarang, jumlah: 1 });
      return 1;
    }
    lama.jumlah += 1;
    return lama.jumlah;
  }
  try {
    const pipe = redis.pipeline();
    pipe.incr(kunci);
    pipe.expire(kunci, Math.ceil(jendelaMs / 1000));
    const [hasilInc] = (await pipe.exec()) as [unknown, unknown];
    return Number(hasilInc);
  } catch {
    const sekarang = Date.now();
    const lama = catatanLokal.get(kunci);
    if (!lama || sekarang - lama.mulai >= jendelaMs) {
      catatanLokal.set(kunci, { mulai: sekarang, jumlah: 1 });
      return 1;
    }
    lama.jumlah += 1;
    return lama.jumlah;
  }
}

export async function lewatRateLimit(
  kunci: string,
  batas: number,
  jendelaMs: number,
): Promise<boolean> {
  const jumlah = await incrementRedis(kunci, jendelaMs);
  return jumlah <= batas;
}

if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const batasWaktu = Date.now() - 10 * 60_000;
    for (const [kunci, nilai] of catatanLokal) {
      if (nilai.mulai < batasWaktu) catatanLokal.delete(kunci);
    }
  }, 10 * 60_000).unref?.();
}