-- Suara Kader: posting ringan, reaksi, dan komentar.

CREATE TABLE IF NOT EXISTS "PostinganKader" (
    "id" TEXT NOT NULL,
    "penulisId" TEXT NOT NULL,
    "isi" TEXT NOT NULL,
    "gambarUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'TERBIT',
    "jumlahLaporan" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PostinganKader_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ReaksiPostingan" (
    "id" TEXT NOT NULL,
    "postinganId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "jenis" TEXT NOT NULL DEFAULT 'APRESIASI',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReaksiPostingan_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "KomentarPostingan" (
    "id" TEXT NOT NULL,
    "postinganId" TEXT NOT NULL,
    "penulisId" TEXT NOT NULL,
    "isi" TEXT NOT NULL,
    "status" "StatusKomentar" NOT NULL DEFAULT 'TAMPIL',
    "jumlahLaporan" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "KomentarPostingan_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ReaksiPostingan_postinganId_userId_key" ON "ReaksiPostingan"("postinganId", "userId");
CREATE INDEX IF NOT EXISTS "PostinganKader_penulisId_createdAt_idx" ON "PostinganKader"("penulisId", "createdAt");
CREATE INDEX IF NOT EXISTS "PostinganKader_status_createdAt_idx" ON "PostinganKader"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "ReaksiPostingan_postinganId_idx" ON "ReaksiPostingan"("postinganId");
CREATE INDEX IF NOT EXISTS "KomentarPostingan_postinganId_createdAt_idx" ON "KomentarPostingan"("postinganId", "createdAt");
CREATE INDEX IF NOT EXISTS "KomentarPostingan_penulisId_idx" ON "KomentarPostingan"("penulisId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PostinganKader_penulisId_fkey') THEN
    ALTER TABLE "PostinganKader" ADD CONSTRAINT "PostinganKader_penulisId_fkey" FOREIGN KEY ("penulisId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ReaksiPostingan_postinganId_fkey') THEN
    ALTER TABLE "ReaksiPostingan" ADD CONSTRAINT "ReaksiPostingan_postinganId_fkey" FOREIGN KEY ("postinganId") REFERENCES "PostinganKader"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ReaksiPostingan_userId_fkey') THEN
    ALTER TABLE "ReaksiPostingan" ADD CONSTRAINT "ReaksiPostingan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'KomentarPostingan_postinganId_fkey') THEN
    ALTER TABLE "KomentarPostingan" ADD CONSTRAINT "KomentarPostingan_postinganId_fkey" FOREIGN KEY ("postinganId") REFERENCES "PostinganKader"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'KomentarPostingan_penulisId_fkey') THEN
    ALTER TABLE "KomentarPostingan" ADD CONSTRAINT "KomentarPostingan_penulisId_fkey" FOREIGN KEY ("penulisId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
