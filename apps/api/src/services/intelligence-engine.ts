import { prisma } from '@giro-alvinegro/database';
import type { Prisma } from '@giro-alvinegro/database';
import { environment } from '../config.js';
import { ApiError } from '../lib/errors.js';
import { classifyTopic, compareTitles, digestTitle, normalizeTitle, shouldClusterByEmbedding, titleTokens } from './intelligence-text.js';
import { embedRawArticle, embeddingDimensions } from './article-embeddings.js';
const activeProcessing = new Set<string>();
const semanticModel = environment.GEMINI_EMBEDDING_MODEL;

async function findSemanticClusterScores(transaction: Prisma.TransactionClient, embedding: number[] | null, candidateIds: string[]) {
  if (!embedding || !candidateIds.length) return new Map<string, number>();
  const vectorText = `[${embedding.join(',')}]`;
  const matches = await transaction.$queryRaw<Array<{ storyClusterId: string; similarity: number }>>`
    WITH nearest AS (
      SELECT raw_article_id, 1 - (embedding <=> ${vectorText}::vector) AS similarity
      FROM raw_article_embeddings
      WHERE embedding_model = ${semanticModel} AND dimensions = ${embeddingDimensions}
      ORDER BY embedding <=> ${vectorText}::vector
      LIMIT 300
    )
    SELECT ca.story_cluster_id AS "storyClusterId", MAX(nearest.similarity)::float AS similarity
    FROM nearest
    JOIN cluster_articles ca ON ca.raw_article_id = nearest.raw_article_id
    WHERE ca.story_cluster_id = ANY(${candidateIds}::uuid[])
    GROUP BY ca.story_cluster_id
  `;
  return new Map(matches.map(({ storyClusterId, similarity }) => [storyClusterId, similarity]));
}

function isSerializationConflict(error: unknown) {
  return Boolean(error && typeof error === 'object' && 'code' in error && error.code === 'P2034');
}

export async function processRawArticle(rawArticleId: string) {
  if (activeProcessing.has(rawArticleId)) throw new ApiError(409, 'PROCESSING_IN_PROGRESS', 'Este item já está sendo processado');
  activeProcessing.add(rawArticleId);
  try {
    const preview = await prisma.rawArticle.findUnique({ where: { id: rawArticleId }, select: { status: true, title: true, contentExcerpt: true } });
    const articleEmbedding = preview?.status === 'DISCOVERED' ? await embedRawArticle(preview.title, preview.contentExcerpt) : null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await prisma.$transaction(async (transaction) => {
          const raw = await transaction.rawArticle.findUnique({
            where: { id: rawArticleId },
            include: { source: { select: { id: true, name: true } }, clusters: { take: 1, orderBy: { assignedAt: 'desc' }, select: { storyClusterId: true, similarity: true } } },
          });
          if (!raw) throw new ApiError(404, 'NOT_FOUND', 'Item coletado não encontrado');
          if (raw.status !== 'DISCOVERED') return { rawArticleId, status: raw.status, clusterId: raw.clusters[0]?.storyClusterId ?? null, similarity: raw.clusters[0]?.similarity ?? null, repeated: true };

          const tokens = titleTokens(raw.title);
          if (tokens.size === 0) {
            await transaction.rawArticle.updateMany({ where: { id: raw.id, status: 'DISCOVERED' }, data: { status: 'QUARANTINED' } });
            return { rawArticleId, status: 'QUARANTINED', clusterId: null, similarity: null, repeated: false };
          }

          const existingCanonical = raw.canonicalUrl ? await transaction.rawArticle.findFirst({
            where: {
              id: { not: raw.id }, canonicalUrl: raw.canonicalUrl, status: { not: 'DUPLICATE' },
              clusters: { some: { cluster: { status: { in: ['OPEN', 'MONITORING'] } } } },
            },
            include: { clusters: { take: 1, orderBy: { assignedAt: 'desc' } } },
          }) : null;

          const topicKey = classifyTopic(raw.title);
          let clusterId = existingCanonical?.clusters[0]?.storyClusterId ?? null;
          let similarity: number | null = existingCanonical ? 1 : null;
          let isDuplicate = Boolean(existingCanonical);

          if (!clusterId) {
            const candidates = await transaction.storyCluster.findMany({
              where: {
                status: { in: ['OPEN', 'MONITORING'] },
                lastUpdatedAt: { gte: new Date(Date.now() - 72 * 60 * 60_000) },
                ...(!articleEmbedding ? (topicKey ? { OR: [{ topicKey }, { topicKey: null }] } : { topicKey: null }) : {}),
              },
              include: { rawArticles: { take: 30, orderBy: { assignedAt: 'desc' }, include: { rawArticle: { select: { title: true, status: true } } } } },
              orderBy: { lastUpdatedAt: 'desc' }, take: 250,
            });
            const semanticScores = await findSemanticClusterScores(transaction, articleEmbedding, candidates.map(({ id }) => id));
            let best: { id: string; score: number; exactHeadline: boolean } | null = null;
            for (const candidate of candidates) {
              const comparisons = candidate.rawArticles.map(({ rawArticle: existing }) => compareTitles(raw.title, existing.title));
              const lexicalScore = Math.max(0, ...comparisons.map(({ score }) => score));
              const overlap = Math.max(0, ...candidate.rawArticles.map(({ rawArticle: existing }) => compareTitles(raw.title, existing.title).overlap));
              const semanticScore = semanticScores.get(candidate.id) ?? null;
              const score = Math.max(lexicalScore, semanticScore ?? 0);
              const exactHeadline = candidate.rawArticles.some(({ rawArticle: existing }) => existing.status !== 'DUPLICATE' && normalizeTitle(existing.title) === normalizeTitle(raw.title));
              const matchesLexically = lexicalScore >= 0.45 && overlap >= 2;
              const matchesSemantically = shouldClusterByEmbedding(semanticScore, overlap);
              if ((matchesLexically || matchesSemantically || exactHeadline) && (!best || score > best.score || score === best.score && exactHeadline && !best.exactHeadline)) best = { id: candidate.id, score, exactHeadline };
            }
            if (best) { clusterId = best.id; similarity = best.score; isDuplicate = best.exactHeadline; }
          }

          if (!clusterId) {
            const cluster = await transaction.storyCluster.create({ data: { subject: raw.title, topicKey } });
            clusterId = cluster.id;
            isDuplicate = false;
          } else {
            await transaction.storyCluster.update({ where: { id: clusterId }, data: { lastUpdatedAt: new Date(), ...(topicKey ? { topicKey } : {}), ...(similarity !== null ? { confidence: Math.round(similarity * 100) } : {}) } });
          }

          const nextStatus = isDuplicate ? 'DUPLICATE' : 'ASSIGNED';
          const changed = await transaction.rawArticle.updateMany({ where: { id: raw.id, status: 'DISCOVERED' }, data: { status: nextStatus } });
          if (changed.count !== 1) throw Object.assign(new Error('ALREADY_PROCESSED'), { code: 'P2034' });

          await transaction.clusterArticle.create({ data: { storyClusterId: clusterId, rawArticleId: raw.id, similarity } });
          if (articleEmbedding) {
            await transaction.$executeRaw`
              INSERT INTO raw_article_embeddings (raw_article_id, embedding_model, dimensions, embedding)
              VALUES (${raw.id}::uuid, ${semanticModel}, ${embeddingDimensions}, ${`[${articleEmbedding.join(',')}]`}::vector)
              ON CONFLICT (raw_article_id, embedding_model) DO NOTHING
            `;
          }
          const normalizedHash = digestTitle(raw.title);
          const claim = await transaction.factClaim.upsert({
            where: { storyClusterId_normalizedHash: { storyClusterId: clusterId, normalizedHash } },
            update: {},
            create: { storyClusterId: clusterId, text: raw.title, normalizedHash, classification: 'UNVERIFIED' },
          });
          await transaction.claimEvidence.upsert({
            where: { factClaimId_rawArticleId: { factClaimId: claim.id, rawArticleId: raw.id } },
            update: {},
            create: { factClaimId: claim.id, rawArticleId: raw.id, stance: 'MENTIONS', excerpt: (raw.contentExcerpt || raw.title).slice(0, 500) },
          });

          return { rawArticleId, status: nextStatus, clusterId, similarity, repeated: false };
        }, { isolationLevel: 'Serializable' });
      } catch (error) {
        if (isSerializationConflict(error) && attempt < 2) continue;
        if (isSerializationConflict(error)) return { rawArticleId, status: 'DISCOVERED', clusterId: null, similarity: null, repeated: true };
        throw error;
      }
    }
    return { rawArticleId, status: 'DISCOVERED', clusterId: null, similarity: null, repeated: true };
  } finally {
    activeProcessing.delete(rawArticleId);
  }
}

export async function processPendingRawArticles(limit = 50) {
  const pending = await prisma.rawArticle.findMany({ where: { status: 'DISCOVERED' }, orderBy: [{ fetchedAt: 'asc' }, { id: 'asc' }], take: Math.min(Math.max(limit, 1), 100), select: { id: true } });
  const results = [];
  for (const item of pending) {
    try { results.push(await processRawArticle(item.id)); }
    catch { results.push({ rawArticleId: item.id, status: 'FAILED', clusterId: null, similarity: null, repeated: false }); }
  }
  return { processed: results.length, assigned: results.filter(({ status }) => status === 'ASSIGNED').length, duplicates: results.filter(({ status }) => status === 'DUPLICATE').length, quarantined: results.filter(({ status }) => status === 'QUARANTINED').length, failed: results.filter(({ status }) => status === 'FAILED').length };
}
