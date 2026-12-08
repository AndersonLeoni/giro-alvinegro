-- DropIndex
DROP INDEX "raw_article_embeddings_embedding_hnsw_idx";

-- RenameIndex
ALTER INDEX "raw_article_embeddings_model_dimensions_idx" RENAME TO "raw_article_embeddings_embedding_model_dimensions_idx";
