CREATE TYPE "StatusAcaraKomunitas" AS ENUM ('TERJADWAL', 'DIBATALKAN');

CREATE TABLE "AcaraKomunitas" (
    "id" TEXT NOT NULL,
    "ruangId" TEXT NOT NULL,
    "judul" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "lokasi" TEXT,
    "mulaiAt" TIMESTAMP(3) NOT NULL,
    "selesaiAt" TIMESTAMP(3) NOT NULL,
    "status" "StatusAcaraKomunitas" NOT NULL DEFAULT 'TERJADWAL',
    "dibuatOlehId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AcaraKomunitas_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RsvpAcaraKomunitas" (
    "acaraId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RsvpAcaraKomunitas_pkey" PRIMARY KEY ("acaraId", "userId")
);

CREATE INDEX "AcaraKomunitas_ruangId_status_mulaiAt_idx"
    ON "AcaraKomunitas"("ruangId", "status", "mulaiAt");
CREATE INDEX "RsvpAcaraKomunitas_userId_createdAt_idx"
    ON "RsvpAcaraKomunitas"("userId", "createdAt");

ALTER TABLE "AcaraKomunitas"
    ADD CONSTRAINT "AcaraKomunitas_ruangId_fkey"
    FOREIGN KEY ("ruangId") REFERENCES "RuangKomunitas"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AcaraKomunitas"
    ADD CONSTRAINT "AcaraKomunitas_dibuatOlehId_fkey"
    FOREIGN KEY ("dibuatOlehId") REFERENCES "User"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "RsvpAcaraKomunitas"
    ADD CONSTRAINT "RsvpAcaraKomunitas_acaraId_fkey"
    FOREIGN KEY ("acaraId") REFERENCES "AcaraKomunitas"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RsvpAcaraKomunitas"
    ADD CONSTRAINT "RsvpAcaraKomunitas_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
