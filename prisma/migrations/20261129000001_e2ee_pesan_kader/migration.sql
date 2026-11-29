-- E2EE & Disappearing Messages untuk pesan antar kader (Fase 1)
-- Menambahkan algoritma enkripsi, nonce, status DIHAPUS, disappearAt,
-- publik kunci enkripsi pada User, dan tabel KunciPercakapan.

-- ============================================================
-- ENUM: StatusPesan (tambah DIHAPUS)
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'StatusPesan') THEN
    CREATE TYPE "StatusPesan" AS ENUM ('TERKIRIM', 'DIBACA', 'DIHAPUS');
  ELSE
    ALTER TYPE "StatusPesan" ADD VALUE IF NOT EXISTS 'DIHAPUS';
  END IF;
END $$;

-- ============================================================
-- ENUM: AlgoritmaEnkripsi (baru)
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'AlgoritmaEnkripsi') THEN
    CREATE TYPE "AlgoritmaEnkripsi" AS ENUM ('NONE', 'AES_GCM');
  END IF;
END $$;

-- ============================================================
-- User: publikKunciEnkripsi
-- ============================================================
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "publikKunciEnkripsi" TEXT;

-- ============================================================
-- Pesan: nonce, algoritma, disappearAt, diubahAt, diubahOlehId
-- ============================================================
ALTER TABLE "Pesan" ADD COLUMN IF NOT EXISTS "nonce" TEXT;
ALTER TABLE "Pesan" ADD COLUMN IF NOT EXISTS "algoritma" "AlgoritmaEnkripsi" NOT NULL DEFAULT 'NONE';
ALTER TABLE "Pesan" ADD COLUMN IF NOT EXISTS "disappearAt" TIMESTAMP(3);
ALTER TABLE "Pesan" ADD COLUMN IF NOT EXISTS "diubahAt" TIMESTAMP(3);
ALTER TABLE "Pesan" ADD COLUMN IF NOT EXISTS "diubahOlehId" TEXT;

-- Index untuk disappearing messages cleanup
CREATE INDEX IF NOT EXISTS "Pesan_disappearAt_idx" ON "Pesan"("disappearAt");

-- Foreign key untuk diubahOlehId -> User
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Pesan_diubahOlehId_fkey'
  ) THEN
    ALTER TABLE "Pesan" ADD CONSTRAINT "Pesan_diubahOlehId_fkey"
      FOREIGN KEY ("diubahOlehId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- ============================================================
-- Tabel baru: KunciPercakapan
-- ============================================================
CREATE TABLE IF NOT EXISTS "KunciPercakapan" (
    "id" TEXT NOT NULL,
    "percakapanId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kunciTerenkripsi" TEXT NOT NULL,
    "diperbaruiAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "KunciPercakapan_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "KunciPercakapan_percakapanId_userId_key"
  ON "KunciPercakapan"("percakapanId", "userId");
CREATE INDEX IF NOT EXISTS "KunciPercakapan_userId_idx" ON "KunciPercakapan"("userId");

ALTER TABLE "KunciPercakapan" ADD CONSTRAINT "KunciPercakapan_percakapanId_fkey"
  FOREIGN KEY ("percakapanId") REFERENCES "Percakapan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KunciPercakapan" ADD CONSTRAINT "KunciPercakapan_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;