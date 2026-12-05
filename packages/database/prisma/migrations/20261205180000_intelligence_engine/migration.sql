-- CreateEnum
CREATE TYPE "evidence_classification" AS ENUM ('official', 'independently_corroborated', 'attributed', 'speculative', 'conflicting', 'unverified');

-- CreateEnum
CREATE TYPE "evidence_stance" AS ENUM ('supports', 'contradicts', 'mentions');

-- AlterTable
ALTER TABLE "story_clusters" ADD COLUMN     "topic_key" VARCHAR(80);

-- CreateTable
CREATE TABLE "fact_claims" (
    "id" UUID NOT NULL,
    "story_cluster_id" UUID NOT NULL,
    "text" VARCHAR(500) NOT NULL,
    "normalized_hash" VARCHAR(64) NOT NULL,
    "classification" "evidence_classification" NOT NULL DEFAULT 'unverified',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "fact_claims_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "claim_evidence" (
    "id" UUID NOT NULL,
    "fact_claim_id" UUID NOT NULL,
    "raw_article_id" UUID NOT NULL,
    "stance" "evidence_stance" NOT NULL DEFAULT 'mentions',
    "excerpt" VARCHAR(500) NOT NULL,
    "observed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "claim_evidence_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "fact_claims_classification_created_at_idx" ON "fact_claims"("classification", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "fact_claims_story_cluster_id_normalized_hash_key" ON "fact_claims"("story_cluster_id", "normalized_hash");

-- CreateIndex
CREATE INDEX "claim_evidence_raw_article_id_idx" ON "claim_evidence"("raw_article_id");

-- CreateIndex
CREATE UNIQUE INDEX "claim_evidence_fact_claim_id_raw_article_id_key" ON "claim_evidence"("fact_claim_id", "raw_article_id");

-- AddForeignKey
ALTER TABLE "fact_claims" ADD CONSTRAINT "fact_claims_story_cluster_id_fkey" FOREIGN KEY ("story_cluster_id") REFERENCES "story_clusters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claim_evidence" ADD CONSTRAINT "claim_evidence_fact_claim_id_fkey" FOREIGN KEY ("fact_claim_id") REFERENCES "fact_claims"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claim_evidence" ADD CONSTRAINT "claim_evidence_raw_article_id_fkey" FOREIGN KEY ("raw_article_id") REFERENCES "raw_articles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
