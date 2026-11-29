-- Audit log pesan & Safety Number (Fase 2)
-- Tabel AuditLogPesan untuk catat akses admin ke data pesan.

CREATE TABLE IF NOT EXISTS "AuditLogPesan" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "aksi" TEXT NOT NULL,
    "targetId" TEXT,
    "detail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLogPesan_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "AuditLogPesan_userId_createdAt_idx"
  ON "AuditLogPesan"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "AuditLogPesan_aksi_idx"
  ON "AuditLogPesan"("aksi");

ALTER TABLE "AuditLogPesan" ADD CONSTRAINT "AuditLogPesan_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;