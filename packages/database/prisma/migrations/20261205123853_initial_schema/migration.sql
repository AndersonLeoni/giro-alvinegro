-- CreateEnum
CREATE TYPE "source_type" AS ENUM ('rss', 'api', 'website', 'official');

-- CreateEnum
CREATE TYPE "fetch_status" AS ENUM ('running', 'succeeded', 'partial', 'failed');

-- CreateEnum
CREATE TYPE "raw_article_status" AS ENUM ('discovered', 'normalized', 'assigned', 'duplicate', 'rejected', 'quarantined');

-- CreateEnum
CREATE TYPE "story_cluster_status" AS ENUM ('open', 'monitoring', 'resolved', 'archived');

-- CreateEnum
CREATE TYPE "entity_type" AS ENUM ('player', 'club', 'person', 'competition', 'organization', 'location', 'other');

-- CreateEnum
CREATE TYPE "article_status" AS ENUM ('draft', 'evaluating', 'queued', 'quarantined', 'scheduled', 'published', 'retracted');

-- CreateEnum
CREATE TYPE "ai_purpose" AS ENUM ('clustering', 'fact_check', 'editorial_generation', 'seo', 'share_card', 'newsletter', 'other');

-- CreateEnum
CREATE TYPE "ai_generation_status" AS ENUM ('completed', 'failed');

-- CreateEnum
CREATE TYPE "evaluation_decision" AS ENUM ('eligible', 'reprocess', 'quarantine', 'blocked');

-- CreateEnum
CREATE TYPE "media_license_type" AS ENUM ('owned', 'licensed', 'public_domain', 'creative_commons', 'permission', 'unknown');

-- CreateEnum
CREATE TYPE "share_format" AS ENUM ('og', 'feed', 'story');

-- CreateEnum
CREATE TYPE "share_channel" AS ENUM ('whatsapp', 'instagram', 'telegram', 'facebook', 'x', 'native', 'copy_link', 'download', 'other');

-- CreateEnum
CREATE TYPE "share_event_type" AS ENUM ('button_click', 'preview', 'image_download', 'native_success', 'link_copy');

-- CreateEnum
CREATE TYPE "subscriber_status" AS ENUM ('pending', 'confirmed', 'unsubscribed', 'bounced');

-- CreateEnum
CREATE TYPE "campaign_status" AS ENUM ('draft', 'scheduled', 'sending', 'sent', 'failed', 'cancelled');

-- CreateEnum
CREATE TYPE "delivery_status" AS ENUM ('queued', 'sent', 'delivered', 'opened', 'clicked', 'bounced', 'complained', 'unsubscribed', 'failed');

-- CreateEnum
CREATE TYPE "workflow_status" AS ENUM ('running', 'succeeded', 'failed', 'waiting', 'retrying', 'cancelled');

-- CreateEnum
CREATE TYPE "log_level" AS ENUM ('debug', 'info', 'warn', 'error');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(320) NOT NULL,
    "display_name" VARCHAR(120) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" UUID NOT NULL,
    "key" VARCHAR(120) NOT NULL,
    "description" TEXT,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_roles" (
    "user_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("user_id","role_id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "role_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("role_id","permission_id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actor_id" UUID,
    "action" VARCHAR(120) NOT NULL,
    "target_type" VARCHAR(100) NOT NULL,
    "target_id" VARCHAR(120),
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sources" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "base_url" TEXT NOT NULL,
    "type" "source_type" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "fetch_interval_minutes" INTEGER NOT NULL DEFAULT 5,
    "trust_weight" INTEGER NOT NULL DEFAULT 50,
    "last_fetched_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "source_fetches" (
    "id" UUID NOT NULL,
    "source_id" UUID NOT NULL,
    "status" "fetch_status" NOT NULL DEFAULT 'running',
    "idempotency_key" VARCHAR(200),
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ(6),
    "records_found" INTEGER NOT NULL DEFAULT 0,
    "error_code" VARCHAR(100),
    "error_summary" TEXT,

    CONSTRAINT "source_fetches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "raw_articles" (
    "id" UUID NOT NULL,
    "source_id" UUID NOT NULL,
    "source_url" TEXT NOT NULL,
    "canonical_url" TEXT,
    "title" VARCHAR(500) NOT NULL,
    "subtitle" TEXT,
    "author" VARCHAR(200),
    "published_at" TIMESTAMPTZ(6),
    "fetched_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "content_excerpt" TEXT,
    "content_hash" VARCHAR(128),
    "metadata" JSONB,
    "status" "raw_article_status" NOT NULL DEFAULT 'discovered',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "raw_articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "entities" (
    "id" UUID NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "normalized_name" VARCHAR(200) NOT NULL,
    "type" "entity_type" NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "entities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "raw_article_entities" (
    "raw_article_id" UUID NOT NULL,
    "entity_id" UUID NOT NULL,
    "confidence" INTEGER,

    CONSTRAINT "raw_article_entities_pkey" PRIMARY KEY ("raw_article_id","entity_id")
);

-- CreateTable
CREATE TABLE "story_clusters" (
    "id" UUID NOT NULL,
    "subject" VARCHAR(500) NOT NULL,
    "status" "story_cluster_status" NOT NULL DEFAULT 'open',
    "confidence" INTEGER,
    "last_updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "story_clusters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cluster_articles" (
    "story_cluster_id" UUID NOT NULL,
    "raw_article_id" UUID NOT NULL,
    "similarity" DOUBLE PRECISION,
    "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cluster_articles_pkey" PRIMARY KEY ("story_cluster_id","raw_article_id")
);

-- CreateTable
CREATE TABLE "story_cluster_entities" (
    "story_cluster_id" UUID NOT NULL,
    "entity_id" UUID NOT NULL,

    CONSTRAINT "story_cluster_entities_pkey" PRIMARY KEY ("story_cluster_id","entity_id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "parent_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tags" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_assets" (
    "id" UUID NOT NULL,
    "storage_key" TEXT NOT NULL,
    "public_url" TEXT,
    "mime_type" VARCHAR(120) NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "alt_text" TEXT,
    "license_type" "media_license_type" NOT NULL DEFAULT 'unknown',
    "license_source" TEXT,
    "rights_expires_at" TIMESTAMPTZ(6),
    "sha256" VARCHAR(64),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "articles" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(220) NOT NULL,
    "title" VARCHAR(240) NOT NULL,
    "subtitle" TEXT,
    "summary" TEXT,
    "content" TEXT NOT NULL,
    "status" "article_status" NOT NULL DEFAULT 'draft',
    "editorial_score" INTEGER,
    "category_id" UUID NOT NULL,
    "story_cluster_id" UUID,
    "hero_media_id" UUID,
    "published_at" TIMESTAMPTZ(6),
    "scheduled_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "article_versions" (
    "id" UUID NOT NULL,
    "article_id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "title" VARCHAR(240) NOT NULL,
    "subtitle" TEXT,
    "summary" TEXT,
    "content" TEXT NOT NULL,
    "change_reason" TEXT,
    "author_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "article_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "article_sources" (
    "article_id" UUID NOT NULL,
    "raw_article_id" UUID NOT NULL,
    "attribution_text" TEXT,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "added_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "article_sources_pkey" PRIMARY KEY ("article_id","raw_article_id")
);

-- CreateTable
CREATE TABLE "article_tags" (
    "article_id" UUID NOT NULL,
    "tag_id" UUID NOT NULL,

    CONSTRAINT "article_tags_pkey" PRIMARY KEY ("article_id","tag_id")
);

-- CreateTable
CREATE TABLE "ai_generations" (
    "id" UUID NOT NULL,
    "article_id" UUID,
    "purpose" "ai_purpose" NOT NULL,
    "provider" VARCHAR(100) NOT NULL,
    "model" VARCHAR(160) NOT NULL,
    "prompt_version" VARCHAR(120) NOT NULL,
    "input_hash" VARCHAR(128),
    "input_metadata" JSONB,
    "output" JSONB,
    "status" "ai_generation_status" NOT NULL DEFAULT 'completed',
    "prompt_tokens" INTEGER,
    "completion_tokens" INTEGER,
    "cost_usd" DECIMAL(12,6),
    "error_code" VARCHAR(100),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_generations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "editorial_evaluations" (
    "id" UUID NOT NULL,
    "article_id" UUID NOT NULL,
    "ai_generation_id" UUID,
    "source_reliability" INTEGER NOT NULL,
    "factual_consistency" INTEGER NOT NULL,
    "originality" INTEGER NOT NULL,
    "relevance" INTEGER NOT NULL,
    "freshness" INTEGER NOT NULL,
    "editorial_quality" INTEGER NOT NULL,
    "total_score" INTEGER NOT NULL,
    "decision" "evaluation_decision" NOT NULL,
    "blocking_reasons" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "editorial_evaluations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "share_cards" (
    "id" UUID NOT NULL,
    "article_id" UUID NOT NULL,
    "media_asset_id" UUID,
    "format" "share_format" NOT NULL,
    "image_url" TEXT NOT NULL,
    "image_hash" VARCHAR(128),
    "template_version" VARCHAR(80) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "share_cards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "share_events" (
    "id" UUID NOT NULL,
    "article_id" UUID NOT NULL,
    "channel" "share_channel" NOT NULL,
    "event_type" "share_event_type" NOT NULL,
    "campaign" VARCHAR(120),
    "content_key" VARCHAR(160),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "share_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "newsletter_subscribers" (
    "id" UUID NOT NULL,
    "email" VARCHAR(320) NOT NULL,
    "status" "subscriber_status" NOT NULL DEFAULT 'pending',
    "consented_at" TIMESTAMPTZ(6),
    "consent_source" VARCHAR(120),
    "confirmed_at" TIMESTAMPTZ(6),
    "unsubscribed_at" TIMESTAMPTZ(6),
    "confirmation_hash" VARCHAR(128),
    "unsubscribe_hash" VARCHAR(128),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "newsletter_subscribers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "newsletter_campaigns" (
    "id" UUID NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "subject" VARCHAR(300) NOT NULL,
    "status" "campaign_status" NOT NULL DEFAULT 'draft',
    "content" TEXT,
    "scheduled_at" TIMESTAMPTZ(6),
    "sent_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "newsletter_campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "newsletter_deliveries" (
    "id" UUID NOT NULL,
    "subscriber_id" UUID NOT NULL,
    "campaign_id" UUID NOT NULL,
    "provider_id" VARCHAR(200),
    "status" "delivery_status" NOT NULL DEFAULT 'queued',
    "sent_at" TIMESTAMPTZ(6),
    "delivered_at" TIMESTAMPTZ(6),
    "error_code" VARCHAR(100),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "newsletter_deliveries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_executions" (
    "id" UUID NOT NULL,
    "workflow_key" VARCHAR(100) NOT NULL,
    "n8n_execution_id" VARCHAR(160),
    "idempotency_key" VARCHAR(200),
    "correlation_id" VARCHAR(160),
    "status" "workflow_status" NOT NULL DEFAULT 'running',
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ(6),
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "error_code" VARCHAR(100),
    "error_summary" TEXT,

    CONSTRAINT "workflow_executions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_logs" (
    "id" UUID NOT NULL,
    "level" "log_level" NOT NULL,
    "event" VARCHAR(160) NOT NULL,
    "message" TEXT NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "system_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_metrics" (
    "id" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "value" DECIMAL(20,6) NOT NULL,
    "labels" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "system_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seo_metrics" (
    "id" UUID NOT NULL,
    "article_id" UUID,
    "metric_date" DATE NOT NULL,
    "source" VARCHAR(80) NOT NULL,
    "impressions" INTEGER NOT NULL DEFAULT 0,
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "click_through_rate" DOUBLE PRECISION,
    "average_position" DOUBLE PRECISION,

    CONSTRAINT "seo_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "roles_name_key" ON "roles"("name");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_key_key" ON "permissions"("key");

-- CreateIndex
CREATE INDEX "user_roles_role_id_idx" ON "user_roles"("role_id");

-- CreateIndex
CREATE INDEX "role_permissions_permission_id_idx" ON "role_permissions"("permission_id");

-- CreateIndex
CREATE INDEX "audit_logs_actor_id_created_at_idx" ON "audit_logs"("actor_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_target_type_target_id_created_at_idx" ON "audit_logs"("target_type", "target_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "sources_slug_key" ON "sources"("slug");

-- CreateIndex
CREATE INDEX "sources_is_active_last_fetched_at_idx" ON "sources"("is_active", "last_fetched_at");

-- CreateIndex
CREATE UNIQUE INDEX "source_fetches_idempotency_key_key" ON "source_fetches"("idempotency_key");

-- CreateIndex
CREATE INDEX "source_fetches_source_id_started_at_idx" ON "source_fetches"("source_id", "started_at");

-- CreateIndex
CREATE INDEX "source_fetches_status_started_at_idx" ON "source_fetches"("status", "started_at");

-- CreateIndex
CREATE INDEX "raw_articles_status_fetched_at_idx" ON "raw_articles"("status", "fetched_at");

-- CreateIndex
CREATE INDEX "raw_articles_published_at_idx" ON "raw_articles"("published_at");

-- CreateIndex
CREATE INDEX "raw_articles_content_hash_idx" ON "raw_articles"("content_hash");

-- CreateIndex
CREATE UNIQUE INDEX "raw_articles_source_id_canonical_url_key" ON "raw_articles"("source_id", "canonical_url");

-- CreateIndex
CREATE INDEX "entities_type_normalized_name_idx" ON "entities"("type", "normalized_name");

-- CreateIndex
CREATE UNIQUE INDEX "entities_normalized_name_type_key" ON "entities"("normalized_name", "type");

-- CreateIndex
CREATE INDEX "raw_article_entities_entity_id_idx" ON "raw_article_entities"("entity_id");

-- CreateIndex
CREATE INDEX "story_clusters_status_last_updated_at_idx" ON "story_clusters"("status", "last_updated_at");

-- CreateIndex
CREATE INDEX "cluster_articles_raw_article_id_idx" ON "cluster_articles"("raw_article_id");

-- CreateIndex
CREATE INDEX "story_cluster_entities_entity_id_idx" ON "story_cluster_entities"("entity_id");

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE INDEX "categories_is_active_sort_order_idx" ON "categories"("is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "tags_slug_key" ON "tags"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "media_assets_storage_key_key" ON "media_assets"("storage_key");

-- CreateIndex
CREATE INDEX "media_assets_license_type_rights_expires_at_idx" ON "media_assets"("license_type", "rights_expires_at");

-- CreateIndex
CREATE INDEX "media_assets_sha256_idx" ON "media_assets"("sha256");

-- CreateIndex
CREATE UNIQUE INDEX "articles_slug_key" ON "articles"("slug");

-- CreateIndex
CREATE INDEX "articles_status_published_at_idx" ON "articles"("status", "published_at");

-- CreateIndex
CREATE INDEX "articles_category_id_status_published_at_idx" ON "articles"("category_id", "status", "published_at");

-- CreateIndex
CREATE INDEX "articles_story_cluster_id_idx" ON "articles"("story_cluster_id");

-- CreateIndex
CREATE INDEX "article_versions_author_id_created_at_idx" ON "article_versions"("author_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "article_versions_article_id_version_key" ON "article_versions"("article_id", "version");

-- CreateIndex
CREATE INDEX "article_sources_raw_article_id_idx" ON "article_sources"("raw_article_id");

-- CreateIndex
CREATE INDEX "article_tags_tag_id_idx" ON "article_tags"("tag_id");

-- CreateIndex
CREATE INDEX "ai_generations_purpose_created_at_idx" ON "ai_generations"("purpose", "created_at");

-- CreateIndex
CREATE INDEX "ai_generations_article_id_created_at_idx" ON "ai_generations"("article_id", "created_at");

-- CreateIndex
CREATE INDEX "ai_generations_provider_model_created_at_idx" ON "ai_generations"("provider", "model", "created_at");

-- CreateIndex
CREATE INDEX "editorial_evaluations_article_id_created_at_idx" ON "editorial_evaluations"("article_id", "created_at");

-- CreateIndex
CREATE INDEX "editorial_evaluations_decision_total_score_idx" ON "editorial_evaluations"("decision", "total_score");

-- CreateIndex
CREATE INDEX "share_cards_media_asset_id_idx" ON "share_cards"("media_asset_id");

-- CreateIndex
CREATE UNIQUE INDEX "share_cards_article_id_format_template_version_key" ON "share_cards"("article_id", "format", "template_version");

-- CreateIndex
CREATE INDEX "share_events_article_id_created_at_idx" ON "share_events"("article_id", "created_at");

-- CreateIndex
CREATE INDEX "share_events_channel_event_type_created_at_idx" ON "share_events"("channel", "event_type", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "newsletter_subscribers_email_key" ON "newsletter_subscribers"("email");

-- CreateIndex
CREATE UNIQUE INDEX "newsletter_subscribers_confirmation_hash_key" ON "newsletter_subscribers"("confirmation_hash");

-- CreateIndex
CREATE UNIQUE INDEX "newsletter_subscribers_unsubscribe_hash_key" ON "newsletter_subscribers"("unsubscribe_hash");

-- CreateIndex
CREATE INDEX "newsletter_subscribers_status_created_at_idx" ON "newsletter_subscribers"("status", "created_at");

-- CreateIndex
CREATE INDEX "newsletter_campaigns_status_scheduled_at_idx" ON "newsletter_campaigns"("status", "scheduled_at");

-- CreateIndex
CREATE INDEX "newsletter_deliveries_campaign_id_status_idx" ON "newsletter_deliveries"("campaign_id", "status");

-- CreateIndex
CREATE INDEX "newsletter_deliveries_subscriber_id_created_at_idx" ON "newsletter_deliveries"("subscriber_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "newsletter_deliveries_subscriber_id_campaign_id_key" ON "newsletter_deliveries"("subscriber_id", "campaign_id");

-- CreateIndex
CREATE UNIQUE INDEX "workflow_executions_n8n_execution_id_key" ON "workflow_executions"("n8n_execution_id");

-- CreateIndex
CREATE UNIQUE INDEX "workflow_executions_idempotency_key_key" ON "workflow_executions"("idempotency_key");

-- CreateIndex
CREATE INDEX "workflow_executions_workflow_key_started_at_idx" ON "workflow_executions"("workflow_key", "started_at");

-- CreateIndex
CREATE INDEX "workflow_executions_status_started_at_idx" ON "workflow_executions"("status", "started_at");

-- CreateIndex
CREATE INDEX "workflow_executions_correlation_id_idx" ON "workflow_executions"("correlation_id");

-- CreateIndex
CREATE INDEX "system_logs_level_created_at_idx" ON "system_logs"("level", "created_at");

-- CreateIndex
CREATE INDEX "system_logs_event_created_at_idx" ON "system_logs"("event", "created_at");

-- CreateIndex
CREATE INDEX "system_metrics_name_created_at_idx" ON "system_metrics"("name", "created_at");

-- CreateIndex
CREATE INDEX "seo_metrics_source_metric_date_idx" ON "seo_metrics"("source", "metric_date");

-- CreateIndex
CREATE UNIQUE INDEX "seo_metrics_article_id_metric_date_source_key" ON "seo_metrics"("article_id", "metric_date", "source");

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_fetches" ADD CONSTRAINT "source_fetches_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "raw_articles" ADD CONSTRAINT "raw_articles_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "raw_article_entities" ADD CONSTRAINT "raw_article_entities_raw_article_id_fkey" FOREIGN KEY ("raw_article_id") REFERENCES "raw_articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "raw_article_entities" ADD CONSTRAINT "raw_article_entities_entity_id_fkey" FOREIGN KEY ("entity_id") REFERENCES "entities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cluster_articles" ADD CONSTRAINT "cluster_articles_story_cluster_id_fkey" FOREIGN KEY ("story_cluster_id") REFERENCES "story_clusters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cluster_articles" ADD CONSTRAINT "cluster_articles_raw_article_id_fkey" FOREIGN KEY ("raw_article_id") REFERENCES "raw_articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "story_cluster_entities" ADD CONSTRAINT "story_cluster_entities_story_cluster_id_fkey" FOREIGN KEY ("story_cluster_id") REFERENCES "story_clusters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "story_cluster_entities" ADD CONSTRAINT "story_cluster_entities_entity_id_fkey" FOREIGN KEY ("entity_id") REFERENCES "entities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "articles" ADD CONSTRAINT "articles_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "articles" ADD CONSTRAINT "articles_story_cluster_id_fkey" FOREIGN KEY ("story_cluster_id") REFERENCES "story_clusters"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "articles" ADD CONSTRAINT "articles_hero_media_id_fkey" FOREIGN KEY ("hero_media_id") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_versions" ADD CONSTRAINT "article_versions_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_versions" ADD CONSTRAINT "article_versions_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_sources" ADD CONSTRAINT "article_sources_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_sources" ADD CONSTRAINT "article_sources_raw_article_id_fkey" FOREIGN KEY ("raw_article_id") REFERENCES "raw_articles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_tags" ADD CONSTRAINT "article_tags_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_tags" ADD CONSTRAINT "article_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_generations" ADD CONSTRAINT "ai_generations_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "editorial_evaluations" ADD CONSTRAINT "editorial_evaluations_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "editorial_evaluations" ADD CONSTRAINT "editorial_evaluations_ai_generation_id_fkey" FOREIGN KEY ("ai_generation_id") REFERENCES "ai_generations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "share_cards" ADD CONSTRAINT "share_cards_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "share_cards" ADD CONSTRAINT "share_cards_media_asset_id_fkey" FOREIGN KEY ("media_asset_id") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "share_events" ADD CONSTRAINT "share_events_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "newsletter_deliveries" ADD CONSTRAINT "newsletter_deliveries_subscriber_id_fkey" FOREIGN KEY ("subscriber_id") REFERENCES "newsletter_subscribers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "newsletter_deliveries" ADD CONSTRAINT "newsletter_deliveries_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "newsletter_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seo_metrics" ADD CONSTRAINT "seo_metrics_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Editorial scores and confidence values use the 0-100 scale in the requirements.
ALTER TABLE "sources" ADD CONSTRAINT "sources_trust_weight_range" CHECK ("trust_weight" BETWEEN 0 AND 100);
ALTER TABLE "sources" ADD CONSTRAINT "sources_fetch_interval_positive" CHECK ("fetch_interval_minutes" > 0);
ALTER TABLE "source_fetches" ADD CONSTRAINT "source_fetches_records_found_nonnegative" CHECK ("records_found" >= 0);
ALTER TABLE "raw_article_entities" ADD CONSTRAINT "raw_article_entities_confidence_range" CHECK ("confidence" IS NULL OR "confidence" BETWEEN 0 AND 100);
ALTER TABLE "story_clusters" ADD CONSTRAINT "story_clusters_confidence_range" CHECK ("confidence" IS NULL OR "confidence" BETWEEN 0 AND 100);
ALTER TABLE "cluster_articles" ADD CONSTRAINT "cluster_articles_similarity_range" CHECK ("similarity" IS NULL OR "similarity" BETWEEN 0 AND 1);
ALTER TABLE "articles" ADD CONSTRAINT "articles_editorial_score_range" CHECK ("editorial_score" IS NULL OR "editorial_score" BETWEEN 0 AND 100);
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_dimensions_positive" CHECK (("width" IS NULL OR "width" > 0) AND ("height" IS NULL OR "height" > 0));
ALTER TABLE "ai_generations" ADD CONSTRAINT "ai_generations_token_counts_nonnegative" CHECK (("prompt_tokens" IS NULL OR "prompt_tokens" >= 0) AND ("completion_tokens" IS NULL OR "completion_tokens" >= 0));
ALTER TABLE "ai_generations" ADD CONSTRAINT "ai_generations_cost_nonnegative" CHECK ("cost_usd" IS NULL OR "cost_usd" >= 0);
ALTER TABLE "editorial_evaluations" ADD CONSTRAINT "editorial_evaluations_scores_range" CHECK ("source_reliability" BETWEEN 0 AND 100 AND "factual_consistency" BETWEEN 0 AND 100 AND "originality" BETWEEN 0 AND 100 AND "relevance" BETWEEN 0 AND 100 AND "freshness" BETWEEN 0 AND 100 AND "editorial_quality" BETWEEN 0 AND 100 AND "total_score" BETWEEN 0 AND 100);
ALTER TABLE "workflow_executions" ADD CONSTRAINT "workflow_executions_retry_count_nonnegative" CHECK ("retry_count" >= 0);
ALTER TABLE "seo_metrics" ADD CONSTRAINT "seo_metrics_counts_nonnegative" CHECK ("impressions" >= 0 AND "clicks" >= 0);
ALTER TABLE "seo_metrics" ADD CONSTRAINT "seo_metrics_rates_nonnegative" CHECK (("click_through_rate" IS NULL OR "click_through_rate" >= 0) AND ("average_position" IS NULL OR "average_position" >= 0));
