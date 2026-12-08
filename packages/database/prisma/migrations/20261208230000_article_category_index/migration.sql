CREATE TABLE "article_categories" (
    "article_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "article_categories_pkey" PRIMARY KEY ("article_id", "category_id")
);

INSERT INTO "article_categories" ("article_id", "category_id", "is_primary")
SELECT "id", "category_id", true
FROM "articles"
ON CONFLICT DO NOTHING;

CREATE INDEX "article_categories_category_id_article_id_idx" ON "article_categories"("category_id", "article_id");
CREATE INDEX "article_categories_article_id_is_primary_idx" ON "article_categories"("article_id", "is_primary");

ALTER TABLE "article_categories"
ADD CONSTRAINT "article_categories_article_id_fkey"
FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "article_categories"
ADD CONSTRAINT "article_categories_category_id_fkey"
FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
