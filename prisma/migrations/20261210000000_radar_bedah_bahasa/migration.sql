CREATE TYPE "ModeRadar" AS ENUM ('BEDAH_BAHASA', 'BANDINGKAN_SUMBER');
CREATE TYPE "JenisRadarCatatanBahasa" AS ENUM (
    'DIKSI_EVALUATIF',
    'TARIKAN_EMOSIONAL',
    'POLARISASI',
    'KLAIM_TANPA_ATRIBUSI',
    'AKTOR_TERSAMARKAN',
    'JUDUL_TAK_SEJALAN',
    'DILEMA_PALSU',
    'REPETISI_PERSUASIF'
);

ALTER TABLE "RadarLaporan"
ADD COLUMN "mode" "ModeRadar" NOT NULL DEFAULT 'BANDINGKAN_SUMBER';

CREATE TABLE "RadarCatatanBahasa" (
    "id" TEXT NOT NULL,
    "laporanId" TEXT NOT NULL,
    "sumberId" TEXT NOT NULL,
    "jenis" "JenisRadarCatatanBahasa" NOT NULL,
    "judul" VARCHAR(120) NOT NULL,
    "kutipan" VARCHAR(500) NOT NULL,
    "analisis" TEXT NOT NULL,
    "pembacaanAlternatif" TEXT NOT NULL,
    "saranVerifikasi" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RadarCatatanBahasa_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "RadarCatatanBahasa_laporanId_jenis_idx"
ON "RadarCatatanBahasa"("laporanId", "jenis");

CREATE INDEX "RadarCatatanBahasa_sumberId_idx"
ON "RadarCatatanBahasa"("sumberId");

ALTER TABLE "RadarCatatanBahasa"
ADD CONSTRAINT "RadarCatatanBahasa_laporanId_fkey"
FOREIGN KEY ("laporanId") REFERENCES "RadarLaporan"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RadarCatatanBahasa"
ADD CONSTRAINT "RadarCatatanBahasa_sumberId_fkey"
FOREIGN KEY ("sumberId") REFERENCES "RadarSumber"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
