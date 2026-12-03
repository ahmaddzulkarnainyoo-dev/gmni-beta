CREATE TABLE "JajakPendapatKomunitas" (
    "id" TEXT NOT NULL,
    "ruangId" TEXT NOT NULL,
    "pertanyaan" VARCHAR(180) NOT NULL,
    "tutupAt" TIMESTAMP(3) NOT NULL,
    "dibuatOlehId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "JajakPendapatKomunitas_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PilihanJajakPendapat" (
    "id" TEXT NOT NULL,
    "jajakPendapatId" TEXT NOT NULL,
    "teks" VARCHAR(80) NOT NULL,
    "urutan" INTEGER NOT NULL,
    CONSTRAINT "PilihanJajakPendapat_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SuaraJajakPendapat" (
    "jajakPendapatId" TEXT NOT NULL,
    "pilihanId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SuaraJajakPendapat_pkey" PRIMARY KEY ("jajakPendapatId", "userId")
);

CREATE INDEX "JajakPendapatKomunitas_ruangId_createdAt_idx"
    ON "JajakPendapatKomunitas"("ruangId", "createdAt");
CREATE INDEX "JajakPendapatKomunitas_tutupAt_idx"
    ON "JajakPendapatKomunitas"("tutupAt");
CREATE UNIQUE INDEX "PilihanJajakPendapat_id_jajakPendapatId_key"
    ON "PilihanJajakPendapat"("id", "jajakPendapatId");
CREATE UNIQUE INDEX "PilihanJajakPendapat_jajakPendapatId_urutan_key"
    ON "PilihanJajakPendapat"("jajakPendapatId", "urutan");
CREATE INDEX "SuaraJajakPendapat_jajakPendapatId_pilihanId_idx"
    ON "SuaraJajakPendapat"("jajakPendapatId", "pilihanId");

ALTER TABLE "JajakPendapatKomunitas"
    ADD CONSTRAINT "JajakPendapatKomunitas_ruangId_fkey"
    FOREIGN KEY ("ruangId") REFERENCES "RuangKomunitas"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "JajakPendapatKomunitas"
    ADD CONSTRAINT "JajakPendapatKomunitas_dibuatOlehId_fkey"
    FOREIGN KEY ("dibuatOlehId") REFERENCES "User"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PilihanJajakPendapat"
    ADD CONSTRAINT "PilihanJajakPendapat_jajakPendapatId_fkey"
    FOREIGN KEY ("jajakPendapatId") REFERENCES "JajakPendapatKomunitas"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SuaraJajakPendapat"
    ADD CONSTRAINT "SuaraJajakPendapat_jajakPendapatId_fkey"
    FOREIGN KEY ("jajakPendapatId") REFERENCES "JajakPendapatKomunitas"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SuaraJajakPendapat"
    ADD CONSTRAINT "SuaraJajakPendapat_pilihanId_jajakPendapatId_fkey"
    FOREIGN KEY ("pilihanId", "jajakPendapatId")
    REFERENCES "PilihanJajakPendapat"("id", "jajakPendapatId")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SuaraJajakPendapat"
    ADD CONSTRAINT "SuaraJajakPendapat_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
