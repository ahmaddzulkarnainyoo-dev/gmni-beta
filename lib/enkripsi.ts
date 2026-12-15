/** Utilitas enkripsi sisi KLIEN untuk E2EE pesan antar kader (Fase 1).
 *
 * Semua operasi kunci privat dan dekripsi isi pesan dilakukan di browser
 * (Web Crypto API). Server/API hanya menyimpan dan mengembalikan ciphertext;
 * server tidak pernah melihat plaintext isi pesan.
 *
 * Arsitektur (hybrid envelope):
 * 1. Setiap pengguna punya pasangan kunci RSA-OAEP (2048-bit).
 *    - Kunci publik disimpan di DB (User.publikKunciEnkripsi).
 *    - Kunci privat disimpan di IndexedDB browser.
 * 2. Setiap percakapan punya kunci simetri AES-GCM 256-bit (conversation key).
 *    - Kunci ini dibungkus dengan kunci publik RSA setiap anggota
 *    dan disimpan di tabel KunciPercakapan.
 * 3. Setiap pesan dienkripsi AES-GCM dengan conversation key. Nonce acak
 *    per pesan. Ciphertext disimpan di Pesan.isi, nonce di Pesan.nonce.
 */

function randomId(len = 21): string {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  const buf = new Uint8Array(len);
  crypto.getRandomValues(buf);
  for (let i = 0; i < len; i++) out += chars[buf[i] % chars.length];
  return out;
}

function b64Enc(buf: ArrayBuffer): string {
  const bytes = Array.from(new Uint8Array(buf));
  const bin = bytes.map((b) => String.fromCharCode(b)).join("");
  return btoa(bin);
}

function b64Dec(str: string): Uint8Array {
  const bin = atob(str);
  return Uint8Array.from(bin, (m) => m.codePointAt(0)!);
}

function toArrayBuffer(view: Uint8Array): ArrayBuffer {
  return view.buffer as ArrayBuffer;
}

/** Generate pasangan kunci RSA-OAEP 2048-bit di browser. */
export async function generateRsaKeyPair(): Promise<CryptoKeyPair> {
  return crypto.subtle.generateKey(
    {
      name: "RSA-OAEP",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["encrypt", "decrypt", "unwrapKey"],
  );
}

/** Export kunci publik sebagai base64 SPKI (untuk disimpan DB). */
export async function exportPublicKeyB64(
  publicKey: CryptoKey,
): Promise<string> {
  const spki = await crypto.subtle.exportKey("spki", publicKey);
  return b64Enc(spki);
}

/** Import kunci publik dari base64 SPKI. */
export async function importPublicKeyB64(b64: string): Promise<CryptoKey> {
  const spki = b64Dec(b64);
  return crypto.subtle.importKey(
    "spki",
    toArrayBuffer(spki),
    { name: "RSA-OAEP", hash: "SHA-256" },
    true,
    ["encrypt"],
  );
}

/** Wrap (enkripsi) kunci simetri AES dengan kunci publik RSA (OAEP). */
export async function wrapKunci(
  kunciAes: CryptoKey,
  publicKey: CryptoKey,
): Promise<string> {
  const wrapped = await crypto.subtle.wrapKey(
    "jwk",
    kunciAes,
    publicKey,
    { name: "RSA-OAEP" },
  );
  return b64Enc(wrapped);
}

/** Unwrap (dekripsi) kunci simetri AES dengan kunci privat RSA. */
export async function unwrapKunci(
  wrappedB64: string,
  privateKey: CryptoKey,
): Promise<CryptoKey> {
  const wrapped = b64Dec(wrappedB64);
  return crypto.subtle.unwrapKey(
    "jwk",
    toArrayBuffer(wrapped),
    privateKey,
    { name: "RSA-OAEP" },
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"],
  );
}

/** Buat kunci simetri AES-GCM 256-bit baru (conversation key). */
export async function generateAesKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"],
  );
}

/** Enkripsi teks plaintext dengan AES-GCM. */
export async function encryptAesGcm(
  plaintext: string,
  kunci: CryptoKey,
): Promise<{ ciphertextB64: string; nonceB64: string }> {
  const encoder = new TextEncoder();
  const data = encoder.encode(plaintext);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    kunci,
    data,
  );
  return {
    ciphertextB64: b64Enc(ciphertext),
    nonceB64: b64Enc(toArrayBuffer(iv)),
  };
}

/** Dekripsi ciphertext AES-GCM. */
export async function decryptAesGcm(
  ciphertextB64: string,
  nonceB64: string,
  kunci: CryptoKey,
): Promise<string> {
  const ct = b64Dec(ciphertextB64);
  const iv = b64Dec(nonceB64);
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: toArrayBuffer(iv) },
    kunci,
    toArrayBuffer(ct),
  );
  return new TextDecoder().decode(decrypted);
}

/** Sidik jari (safety number) kunci publik — untuk verifikasi manual. */
export async function safetyNumber(publicKeyB64: string): Promise<string> {
  const spki = b64Dec(publicKeyB64);
  const hash = await crypto.subtle.digest("SHA-256", toArrayBuffer(spki));
  const hex = Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return hex.match(/.{1,4}/g)!.join(" ");
}

/** Impor kunci privat RSA dari JWK base64 (IndexedDB). */
export async function importPrivateKeyJwk(
  jwkB64: string,
): Promise<CryptoKey> {
  const jwk = JSON.parse(atob(jwkB64)) as JsonWebKey;
  jwk.key_ops = ["decrypt", "unwrapKey"];
  return crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSA-OAEP", hash: "SHA-256" },
    true,
    ["decrypt", "unwrapKey"],
  );
}

/** Export kunci privat RSA sebagai JWK base64 (untuk IndexedDB). */
export async function exportPrivateKeyJwk(
  privateKey: CryptoKey,
): Promise<string> {
  const jwk = (await crypto.subtle.exportKey("jwk", privateKey)) as JsonWebKey;
  return btoa(JSON.stringify(jwk));
}

/* ---------------- IndexedDB: kunci privat per pengguna ---------------- */

const DB_NAME = "marhaen_e2ee";
const STORE_NAME = "private_keys";

async function getDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE_NAME, { keyPath: "userId" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Simpan kunci privat (base64 JWK) untuk user di IndexedDB. */
export async function simpanKunciPrivat(
  userId: string,
  jwkB64: string,
): Promise<void> {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.put({ userId, jwkB64, updatedAt: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** Ambil kunci privat (base64 JWK) untuk user. */
export async function ambilKunciPrivat(userId: string): Promise<string | null> {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(userId);
    req.onsuccess = () => resolve(req.result?.jwkB64 ?? null);
    req.onerror = () => reject(tx.error);
  });
}

/** Hapus kunci privat dari IndexedDB (logout / reset). */
export async function hapusKunciPrivat(userId: string): Promise<void> {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.delete(userId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
