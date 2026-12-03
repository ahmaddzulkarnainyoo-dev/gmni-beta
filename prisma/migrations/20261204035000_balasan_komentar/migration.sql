ALTER TABLE "KomentarPostingan"
    ADD COLUMN "parentId" TEXT;

CREATE INDEX "KomentarPostingan_parentId_createdAt_idx"
    ON "KomentarPostingan"("parentId", "createdAt");

ALTER TABLE "KomentarPostingan"
    ADD CONSTRAINT "KomentarPostingan_parentId_fkey"
    FOREIGN KEY ("parentId") REFERENCES "KomentarPostingan"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
