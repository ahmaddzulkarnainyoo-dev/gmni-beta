CREATE TABLE "BlokirKader" (
    "id" TEXT NOT NULL,
    "pemblokirId" TEXT NOT NULL,
    "diblokirId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BlokirKader_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BlokirKader_pemblokirId_diblokirId_key"
    ON "BlokirKader"("pemblokirId", "diblokirId");
CREATE INDEX "BlokirKader_diblokirId_idx"
    ON "BlokirKader"("diblokirId");

ALTER TABLE "BlokirKader"
    ADD CONSTRAINT "BlokirKader_pemblokirId_fkey"
    FOREIGN KEY ("pemblokirId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BlokirKader"
    ADD CONSTRAINT "BlokirKader_diblokirId_fkey"
    FOREIGN KEY ("diblokirId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
