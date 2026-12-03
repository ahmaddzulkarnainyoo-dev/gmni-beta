CREATE TABLE "PromptKomunitas" (
    "id" TEXT NOT NULL,
    "ruangId" TEXT NOT NULL,
    "pertanyaan" VARCHAR(240) NOT NULL,
    "tutupAt" TIMESTAMP(3) NOT NULL,
    "dibuatOlehId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PromptKomunitas_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ResponsPromptKomunitas" (
    "promptId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "isi" VARCHAR(1000) NOT NULL,
    "status" "StatusKomentar" NOT NULL DEFAULT 'TAMPIL',
    "jumlahLaporan" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ResponsPromptKomunitas_pkey" PRIMARY KEY ("promptId", "userId")
);

CREATE INDEX "PromptKomunitas_ruangId_createdAt_idx"
    ON "PromptKomunitas"("ruangId", "createdAt");
CREATE INDEX "PromptKomunitas_tutupAt_idx"
    ON "PromptKomunitas"("tutupAt");
CREATE INDEX "ResponsPromptKomunitas_promptId_createdAt_idx"
    ON "ResponsPromptKomunitas"("promptId", "createdAt");
CREATE INDEX "ResponsPromptKomunitas_status_jumlahLaporan_idx"
    ON "ResponsPromptKomunitas"("status", "jumlahLaporan");

ALTER TABLE "PromptKomunitas"
    ADD CONSTRAINT "PromptKomunitas_ruangId_fkey"
    FOREIGN KEY ("ruangId") REFERENCES "RuangKomunitas"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PromptKomunitas"
    ADD CONSTRAINT "PromptKomunitas_dibuatOlehId_fkey"
    FOREIGN KEY ("dibuatOlehId") REFERENCES "User"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ResponsPromptKomunitas"
    ADD CONSTRAINT "ResponsPromptKomunitas_promptId_fkey"
    FOREIGN KEY ("promptId") REFERENCES "PromptKomunitas"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ResponsPromptKomunitas"
    ADD CONSTRAINT "ResponsPromptKomunitas_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
