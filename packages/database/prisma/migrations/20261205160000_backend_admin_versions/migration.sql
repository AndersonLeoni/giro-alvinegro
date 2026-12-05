-- AlterTable
ALTER TABLE "articles" ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "audit_logs" ADD COLUMN     "idempotency_key" VARCHAR(200);

-- AlterTable
ALTER TABLE "sources" ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- CreateIndex
CREATE UNIQUE INDEX "audit_logs_idempotency_key_key" ON "audit_logs"("idempotency_key");

ALTER TABLE "articles" ADD CONSTRAINT "articles_version_positive" CHECK ("version" > 0);
ALTER TABLE "sources" ADD CONSTRAINT "sources_version_positive" CHECK ("version" > 0);
