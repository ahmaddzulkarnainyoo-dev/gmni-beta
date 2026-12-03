ALTER TABLE "User"
    ADD COLUMN "terimaDigestKomunitas" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "Notifikasi"
    ADD COLUMN "kunciIdempotensi" TEXT;

CREATE UNIQUE INDEX "Notifikasi_kunciIdempotensi_key"
    ON "Notifikasi"("kunciIdempotensi");
