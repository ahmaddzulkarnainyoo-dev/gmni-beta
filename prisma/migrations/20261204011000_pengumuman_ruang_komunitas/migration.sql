CREATE TABLE "PengumumanRuang" (
    "id" TEXT NOT NULL,
    "ruangId" TEXT NOT NULL,
    "judul" VARCHAR(100) NOT NULL,
    "isi" TEXT NOT NULL,
    "tautanUrl" VARCHAR(500),
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "dibuatOlehId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PengumumanRuang_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PengumumanRuang_ruangId_key" ON "PengumumanRuang"("ruangId");

ALTER TABLE "PengumumanRuang"
    ADD CONSTRAINT "PengumumanRuang_ruangId_fkey"
    FOREIGN KEY ("ruangId") REFERENCES "RuangKomunitas"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PengumumanRuang"
    ADD CONSTRAINT "PengumumanRuang_dibuatOlehId_fkey"
    FOREIGN KEY ("dibuatOlehId") REFERENCES "User"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
