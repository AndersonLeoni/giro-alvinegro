ALTER TYPE "ai_generation_status" ADD VALUE IF NOT EXISTS 'running' BEFORE 'completed';

ALTER TABLE "ai_generations" ADD COLUMN "idempotency_key" VARCHAR(200);
CREATE UNIQUE INDEX "ai_generations_idempotency_key_key" ON "ai_generations"("idempotency_key");

ALTER TABLE "articles" ADD COLUMN "seo_title" VARCHAR(240);
ALTER TABLE "articles" ADD COLUMN "seo_description" VARCHAR(320);
ALTER TABLE "articles" ADD COLUMN "seo_keywords" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
