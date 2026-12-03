CREATE TABLE "RuangKomunitas" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "aturan" TEXT NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "tagId" TEXT NOT NULL,
    "moderatorId" TEXT NOT NULL,
    "dibuatOlehId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RuangKomunitas_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "KeanggotaanRuang" (
    "ruangId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "KeanggotaanRuang_pkey" PRIMARY KEY ("ruangId", "userId")
);

CREATE UNIQUE INDEX "RuangKomunitas_tagId_key" ON "RuangKomunitas"("tagId");
CREATE INDEX "RuangKomunitas_aktif_nama_idx" ON "RuangKomunitas"("aktif", "nama");
CREATE INDEX "RuangKomunitas_moderatorId_idx" ON "RuangKomunitas"("moderatorId");
CREATE INDEX "KeanggotaanRuang_userId_joinedAt_idx" ON "KeanggotaanRuang"("userId", "joinedAt");

ALTER TABLE "RuangKomunitas"
    ADD CONSTRAINT "RuangKomunitas_tagId_fkey"
    FOREIGN KEY ("tagId") REFERENCES "Tag"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "RuangKomunitas"
    ADD CONSTRAINT "RuangKomunitas_moderatorId_fkey"
    FOREIGN KEY ("moderatorId") REFERENCES "User"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "RuangKomunitas"
    ADD CONSTRAINT "RuangKomunitas_dibuatOlehId_fkey"
    FOREIGN KEY ("dibuatOlehId") REFERENCES "User"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "KeanggotaanRuang"
    ADD CONSTRAINT "KeanggotaanRuang_ruangId_fkey"
    FOREIGN KEY ("ruangId") REFERENCES "RuangKomunitas"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "KeanggotaanRuang"
    ADD CONSTRAINT "KeanggotaanRuang_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
