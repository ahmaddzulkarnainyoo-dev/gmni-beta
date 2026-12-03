ALTER TABLE "User"
    ADD COLUMN "fokusIsuPublik" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "FokusIsuKader" (
    "userId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,
    CONSTRAINT "FokusIsuKader_pkey" PRIMARY KEY ("userId", "tagId")
);

CREATE INDEX "FokusIsuKader_tagId_userId_idx"
    ON "FokusIsuKader"("tagId", "userId");

ALTER TABLE "FokusIsuKader"
    ADD CONSTRAINT "FokusIsuKader_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "FokusIsuKader"
    ADD CONSTRAINT "FokusIsuKader_tagId_fkey"
    FOREIGN KEY ("tagId") REFERENCES "Tag"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
