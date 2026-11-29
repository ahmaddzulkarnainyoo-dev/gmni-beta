CREATE TYPE "StatusRadarLaporan" AS ENUM ('PROSES', 'SELESAI', 'GAGAL');
CREATE TYPE "StatusRadarSumber" AS ENUM ('BERHASIL', 'GAGAL', 'TIMEOUT');
CREATE TYPE "JenisRadarPola" AS ENUM ('KEMIRIPAN', 'LONJAKAN_WAKTU', 'KLUSTER_NARASI');
CREATE TYPE "RoleRadarChat" AS ENUM ('USER', 'ASSISTANT');
CREATE TYPE "ProviderAiRadar" AS ENUM ('OPENAI', 'GROQ', 'OPENROUTER', 'GOOGLE');

CREATE TABLE "AiApiKey" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "encryptedKey" TEXT NOT NULL,
    "provider" "ProviderAiRadar" NOT NULL,
    "model" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AiApiKey_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RadarLaporan" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "topik" VARCHAR(160) NOT NULL,
    "status" "StatusRadarLaporan" NOT NULL DEFAULT 'PROSES',
    "ringkasanAi" TEXT,
    "kajianSiapPakai" TEXT,
    "errorCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RadarLaporan_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RadarSumber" (
    "id" TEXT NOT NULL,
    "laporanId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "judul" TEXT,
    "ringkasan" TEXT,
    "tanggal" TIMESTAMP(3),
    "status" "StatusRadarSumber" NOT NULL,
    "errorCode" TEXT,
    CONSTRAINT "RadarSumber_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RadarPola" (
    "id" TEXT NOT NULL,
    "laporanId" TEXT NOT NULL,
    "jenis" "JenisRadarPola" NOT NULL,
    "judul" VARCHAR(180) NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "sumberIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    CONSTRAINT "RadarPola_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RadarChatSesi" (
    "id" TEXT NOT NULL,
    "laporanId" TEXT NOT NULL,
    "pesan" TEXT NOT NULL,
    "role" "RoleRadarChat" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RadarChatSesi_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AiApiKey_userId_key" ON "AiApiKey"("userId");
CREATE INDEX "RadarLaporan_userId_status_createdAt_idx" ON "RadarLaporan"("userId", "status", "createdAt");
CREATE INDEX "RadarSumber_laporanId_status_idx" ON "RadarSumber"("laporanId", "status");
CREATE INDEX "RadarPola_laporanId_jenis_idx" ON "RadarPola"("laporanId", "jenis");
CREATE INDEX "RadarChatSesi_laporanId_createdAt_idx" ON "RadarChatSesi"("laporanId", "createdAt");

ALTER TABLE "AiApiKey" ADD CONSTRAINT "AiApiKey_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RadarLaporan" ADD CONSTRAINT "RadarLaporan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RadarSumber" ADD CONSTRAINT "RadarSumber_laporanId_fkey" FOREIGN KEY ("laporanId") REFERENCES "RadarLaporan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RadarPola" ADD CONSTRAINT "RadarPola_laporanId_fkey" FOREIGN KEY ("laporanId") REFERENCES "RadarLaporan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RadarChatSesi" ADD CONSTRAINT "RadarChatSesi_laporanId_fkey" FOREIGN KEY ("laporanId") REFERENCES "RadarLaporan"("id") ON DELETE CASCADE ON UPDATE CASCADE;