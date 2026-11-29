/** Manajemen kunci E2EE sisi KLIEN untuk pesan antar kader (Fase 1).
 *
 * Flow:
 * 1. generateDanSimpanKunci() — buat pasangan RSA-OAEP di browser,
 *    simpan kunci privat ke IndexedDB, unggah kunci publik ke server.
 * 2. ambilDanUnwrapKunciPercakapan(percakapanId) — ambil kunci simetri
 *    terwrap dari server, unwrap dengan kunci privat, kembalikan CryptoKey AES.
 * 3. enkripsiPesan(plaintext, kunciAes) — AES-GCM encrypt, kembalikan
 *    { ciphertextB64, nonceB64 } untuk dikirim ke server.
 * 4. dekripsiPesan(ciphertextB64, nonceB64, kunciAes) — AES-GCM decrypt.
 */

import {
  ambilKunciPrivat,
  hapusKunciPrivat,
  generateRsaKeyPair,
  exportPublicKeyB64,
  exportPrivateKeyJwk,
  importPrivateKeyJwk,
  simpanKunciPrivat,
  unwrapKunci,
  encryptAesGcm,
  decryptAesGcm,
  safetyNumber,
} from "@/lib/enkripsi";

/* ---------------- Local-first cache: pesan terdekripsi di IndexedDB ---------------- */

const CACHE_DB_NAME = "marhaen_chat_cache";
const CACHE_STORE = "pesan_terdekripsi";

async function getCacheDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(CACHE_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore(CACHE_STORE, {
        keyPath: "id",
      });
      store.createIndex("percakapanId", "percakapanId", { unique: false });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Simpan pesan yang sudah didekripsi ke cache lokal (untuk offline). */
export function simpanPesanCache(
  percakapanId: string,
  pesan: { id: string; isi: string; tanggal: string; pengirimId: string },
): Promise<void> {
  return getCacheDb().then(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(CACHE_STORE, "readwrite");
        tx.objectStore(CACHE_STORE).put({
          ...pesan,
          percakapanId,
          disimpanAt: Date.now(),
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
  );
}

/** Ambil semua pesan terdekripsi dari cache untuk percakapan. */
export async function ambilPesanCache(
  percakapanId: string,
): Promise<Array<{ id: string; isi: string; tanggal: string; pengirimId: string }>> {
  const db = await getCacheDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CACHE_STORE, "readonly");
    const req = tx
      .objectStore(CACHE_STORE)
      .index("percakapanId")
      .getAll(IDBKeyRange.only(percakapanId));
    req.onsuccess = () =>
      resolve(
        (req.result as Array<{
          id: string;
          isi: string;
          tanggal: string;
          pengirimId: string;
        }>).map(({ id, isi, tanggal, pengirimId }) => ({
          id,
          isi,
          tanggal,
          pengirimId,
        })),
      );
    req.onerror = () => reject(req.error ?? tx.error);
  });
}

/** Hapus pesan dari cache (saat logout / burner). */
export async function hapusPesanCache(percakapanId: string): Promise<void> {
  const db = await getCacheDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CACHE_STORE, "readwrite");
    const req = tx
      .objectStore(CACHE_STORE)
      .index("percakapanId")
      .openCursor(IDBKeyRange.only(percakapanId));
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return;
      cursor.delete();
      cursor.continue();
    };
    req.onerror = () => reject(req.error ?? tx.error);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/* ---------------- Forward secrecy: multi-versi kunci ---------------- */

/** Ambil semua versi kunci terwrap untuk percakapan dari server. */
export async function ambilSemuaVersiKunci(
  percakapanId: string,
): Promise<
  Array<{ versi: number; kunciTerenkripsi: string; dibuatAt: string }>
> {
  const res = await fetch(`/api/pesan/${percakapanId}/kunci-versi`);
  if (!res.ok) return [];
  const data = (await res.json()) as {
    kunci?: Array<{
      versi: number;
      kunciTerenkripsi: string;
      dibuatAt: string;
    }>;
  };
  return data.kunci ?? [];
}

/** Unwrap semua versi kunci dengan kunci privat pengguna. Kembalikan map versi -> CryptoKey AES. */
export async function unwrapSemuaVersiKunci(
  userId: string,
  kunciTerenkripsiList: Array<{
    versi: number;
    kunciTerenkripsi: string;
  }>,
): Promise<Map<number, CryptoKey>> {
  const jwkB64 = await ambilKunciPrivat(userId);
  if (!jwkB64) return new Map();
  const privateKey = await importPrivateKeyJwk(jwkB64);

  const hasil = new Map<number, CryptoKey>();
  for (const item of kunciTerenkripsiList) {
    try {
      const kunci = await unwrapKunci(item.kunciTerenkripsi, privateKey);
      hasil.set(item.versi, kunci);
    } catch {
      // gagal unwrap versi ini, lewati
    }
  }
  return hasil;
}

/** Rotasi kunci simetri percakapan (forward secrecy) — panggil API rotasi. */
export async function rotasiKunciPercakapan(
  percakapanId: string,
): Promise<{ versi: number }> {
  const res = await fetch(`/api/pesan/${percakapanId}/rotasi-kunci`, {
    method: "POST",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? "Gagal rotasi kunci.");
  }
  return (await res.json()) as { versi: number };
}

/** Set TTL / mode burner pada percakapan. */
export async function setBurnerRoom(
  percakapanId: string,
  data: {
    modeBurner?: boolean;
    ttlAt?: string;
    burnAfterRead?: boolean;
  },
): Promise<{
  modeBurner: boolean;
  ttlAt: string | null;
  burnAfterRead: boolean;
}> {
  const res = await fetch(`/api/pesan/${percakapanId}/burner`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? "Gagal atur burner.");
  }
  const hasil = (await res.json()) as {
    ok?: boolean;
    percakapan?: {
      modeBurner: boolean;
      ttlAt: string | null;
      burnAfterRead: boolean;
    };
  };
  if (!hasil.ok || !hasil.percakapan) {
    throw new Error("Balasan server untuk pengaturan burner tidak valid.");
  }
  return hasil.percakapan;
}

/** Hasilkan pasangan kunci RSA, simpan privat ke IndexedDB, unggah publik ke server.
 * Dipakai saat pertama kali pengguna membuka fitur pesan (atau saat kunci belum ada).
 */
export async function generateDanSimpanKunci(): Promise<{
  publikKunciB64: string;
  safetyNumber: string;
}> {
  const pair = await generateRsaKeyPair();
  const publikB64 = await exportPublicKeyB64(pair.publicKey);
  const privatJwkB64 = await exportPrivateKeyJwk(pair.privateKey);

  // Simpan kunci privat ke IndexedDB (hanya browser, tidak ke server).
  // Butuh userId — diambil dari session saat dipanggil, tapi di sini kita
  // simpan JWK dulu; caller wajib men-set userId terlebih dahulu via setUserId.
  const userId = await ambilUserIdDariSession();
  if (userId) {
    await simpanKunciPrivat(userId, privatJwkB64);
  }

  // Unggah kunci publik ke server.
  await fetch("/api/pesan/kunci-publik", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publikKunciEnkripsi: publikB64 }),
  });

  const sidikJari = await safetyNumber(publikB64);
  return { publikKunciB64: publikB64, safetyNumber: sidikJari };
}

let currentUserId: string | null = null;

/** Set userId yang aktif (dipanggil dari komponen setelah sesi diketahui). */
export function setUserId(userId: string | null) {
  currentUserId = userId;
}

/** Ambil userId dari session (best-effort via endpoint ringan). */
async function ambilUserIdDariSession(): Promise<string | null> {
  if (currentUserId) return currentUserId;
  try {
    const res = await fetch("/api/auth/session");
    const data = (await res.json()) as { user?: { id?: string } };
    return data.user?.id ?? null;
  } catch {
    return null;
  }
}

/** Ambil kunci simetri AES untuk percakapan dari server, unwrap dengan kunci privat. */
export async function ambilKunciPercakapan(
  percakapanId: string,
): Promise<CryptoKey | null> {
  const userId = currentUserId;
  if (!userId) return null;

  // Ambil kunci privat dari IndexedDB.
  const jwkB64 = await ambilKunciPrivat(userId);
  if (!jwkB64) return null;
  const privateKey = await importPrivateKeyJwk(jwkB64);

  // Ambil kunci terwrap dari server.
  const res = await fetch(`/api/pesan/${percakapanId}/kunci`);
  if (!res.ok) return null;
  const data = (await res.json()) as {
    kunciTerenkripsi?: string;
  };
  if (!data.kunciTerenkripsi) return null;

  return unwrapKunci(data.kunciTerenkripsi, privateKey);
}

/** Enkripsi plaintext dengan kunci AES. Digunakan sebelum kirim ke server. */
export function enkripsiPesan(
  plaintext: string,
  kunciAes: CryptoKey,
): Promise<{ ciphertextB64: string; nonceB64: string }> {
  return encryptAesGcm(plaintext, kunciAes);
}

/** Dekripsi ciphertext dari server. Digunakan setelah terima dari server. */
export function dekripsiPesan(
  ciphertextB64: string,
  nonceB64: string,
  kunciAes: CryptoKey,
): Promise<string> {
  return decryptAesGcm(ciphertextB64, nonceB64, kunciAes);
}

/** Cek apakah pengguna sudah punya kunci publik di server. */
export async function cekKunciTersedia(): Promise<boolean> {
  try {
    const res = await fetch("/api/auth/session");
    const data = (await res.json()) as { user?: { publikKunciEnkripsi?: string } };
    return Boolean(data.user?.publikKunciEnkripsi);
  } catch {
    return false;
  }
}

/** Ambil kunci publik RSA seorang pengguna dari session (untuk safety number). */
export async function ambilKunciPublikUser(): Promise<string | null> {
  try {
    const res = await fetch("/api/auth/session");
    const data = (await res.json()) as { user?: { publikKunciEnkripsi?: string; id?: string } };
    return data.user?.publikKunciEnkripsi ?? null;
  } catch {
    return null;
  }
}

/** Tandai pesan dengan disappearing messages (self-destruct setelah durasi).
 * Mengembalikan tanggal disappearAt dalam format ISO. */
export function hitungDisappearAt(dalamMenit: number): string {
  return new Date(Date.now() + dalamMenit * 60_000).toISOString();
}

/** Simpan status verifikasi safety number di localStorage. */
export function tandaiTerverifikasi(lawanId: string) {
  localStorage.setItem(`safety_${lawanId}`, "1");
}

/** Cek apakah safety number lawan sudah diverifikasi. */
export function cekTerverifikasi(lawanId: string): boolean {
  return localStorage.getItem(`safety_${lawanId}`) === "1";
}

/** Hapus status verifikasi safety number. */
export function resetVerifikasi(lawanId: string) {
  localStorage.removeItem(`safety_${lawanId}`);
}

/** Bersihkan kunci privat IndexedDB saat logout (agar tidak tersisa di browser). */
export async function bersihkanKunciSaatLogout() {
  try {
    const userId = await ambilUserIdDariSession();
    if (userId) await hapusKunciPrivat(userId);
  } catch {
    /* diam — cleanup best-effort */
  }
  // Hapus juga status verifikasi safety number semua lawan
  for (let i = 0; i < localStorage.length; i++) {
    const kunci = localStorage.key(i);
    if (kunci?.startsWith("safety_")) localStorage.removeItem(kunci);
  }
}

/** Ekspor semua fungsi yang perlu session (untuk dipakai di komponen). */
export { ambilUserIdDariSession };