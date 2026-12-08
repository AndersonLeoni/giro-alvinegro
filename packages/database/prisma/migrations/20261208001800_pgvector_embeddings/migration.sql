CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE "raw_article_embeddings" (
    "raw_article_id" UUID NOT NULL,
    "embedding_model" VARCHAR(120) NOT NULL,
    "dimensions" INTEGER NOT NULL,
    "embedding" vector(768) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "raw_article_embeddings_pkey" PRIMARY KEY ("raw_article_id", "embedding_model"),
    CONSTRAINT "raw_article_embeddings_dimensions_check" CHECK ("dimensions" = 768)
);

CREATE INDEX "raw_article_embeddings_model_dimensions_idx"
ON "raw_article_embeddings"("embedding_model", "dimensions");

CREATE INDEX "raw_article_embeddings_embedding_hnsw_idx"
ON "raw_article_embeddings" USING hnsw ("embedding" vector_cosine_ops);

ALTER TABLE "raw_article_embeddings"
ADD CONSTRAINT "raw_article_embeddings_raw_article_id_fkey"
FOREIGN KEY ("raw_article_id") REFERENCES "raw_articles"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
