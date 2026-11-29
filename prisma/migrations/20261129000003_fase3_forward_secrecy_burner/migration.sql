-- Fase 3: Forward Secrecy, Burner Room, Minimisasi Metadata
-- Menambahkan modeBurner/ttlAt/burnAfterRead pada Percakapan,
-- versi/dibuatAt pada KunciPercakapan, dan versiKunci pada Pesan.

-- ============================================================
-- Percakapan: burner room fields
-- ============================================================
ALTER TABLE "Percakapan" ADD COLUMN IF NOT EXISTS "modeBurner" BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE "Percakapan" ADD COLUMN IF NOT EXISTS "ttlAt" TIMESTAMP(3);
ALTER TABLE "Percakapan" ADD COLUMN IF NOT EXISTS "burnAfterRead" BOOLEAN NOT NULL DEFAULT FALSE;
CREATE INDEX IF NOT EXISTS "Percakapan_ttlAt_idx" ON "Percakapan"("ttlAt");

-- ============================================================
-- KunciPercakapan: versi kunci untuk forward secrecy
-- ============================================================
-- Drop unique lama, buat baru dengan versi
DROP INDEX IF EXISTS "KunciPercakapan_percakapanId_userId_key";
ALTER TABLE "KunciPercakapan" ADD COLUMN IF NOT EXISTS "versi" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "KunciPercakapan" ADD COLUMN IF NOT EXISTS "dibuatAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
CREATE UNIQUE INDEX IF NOT EXISTS "KunciPercakapan_percakapanId_userId_versi_key"
  ON "KunciPercakapan"("percakapanId", "userId", "versi");

-- ============================================================
-- Pesan: versiKunci untuk forward secrecy
-- ============================================================
ALTER TABLE "Pesan" ADD COLUMN IF NOT EXISTS "versiKunci" INTEGER NOT NULL DEFAULT 1;