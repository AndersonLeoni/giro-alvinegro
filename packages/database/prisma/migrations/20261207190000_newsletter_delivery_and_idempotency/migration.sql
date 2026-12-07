ALTER TYPE "delivery_status" ADD VALUE IF NOT EXISTS 'sending' BEFORE 'sent';

ALTER TABLE "newsletter_campaigns"
  ADD COLUMN "idempotency_key" VARCHAR(200);

CREATE UNIQUE INDEX "newsletter_campaigns_idempotency_key_key"
  ON "newsletter_campaigns"("idempotency_key");
