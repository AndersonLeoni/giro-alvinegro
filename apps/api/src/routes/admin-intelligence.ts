import type { FastifyInstance } from 'fastify';
import { prisma } from '@giro-alvinegro/database';
import { z } from 'zod';
import { ApiError } from '../lib/errors.js';
import { paginationSchema, parseInput } from '../lib/validation.js';
import { authenticate, currentAdmin, requirePermission } from '../plugins/auth.js';
import { processPendingRawArticles, processRawArticle } from '../services/intelligence-engine.js';
import { writeAudit } from '../services/audit.js';
import { generateEditorialDraft } from '../services/editorial-generation.js';

const clusterQuery = paginationSchema.extend({
  status: z.enum(['OPEN', 'MONITORING', 'RESOLVED', 'ARCHIVED']).optional(),
  topicKey: z.string().trim().min(2).max(80).optional(),
});
const uuidParams = z.object({ id: z.string().uuid() });
const claimParams = z.object({ id: z.string().uuid(), claimId: z.string().uuid() });
const idParamsOpenApi = { type: 'object', required: ['id'], properties: { id: { type: 'string', format: 'uuid' } } };
const claimParamsOpenApi = { type: 'object', required: ['id', 'claimId'], properties: { id: { type: 'string', format: 'uuid' }, claimId: { type: 'string', format: 'uuid' } } };
const classificationSchema = z.enum(['OFFICIAL', 'INDEPENDENTLY_CORROBORATED', 'ATTRIBUTED', 'SPECULATIVE', 'CONFLICTING', 'UNVERIFIED']);
const claimReviewSchema = z.object({
  classification: classificationSchema,
  evidence: z.array(z.object({ rawArticleId: z.string().uuid(), stance: z.enum(['SUPPORTS', 'CONTRADICTS', 'MENTIONS']) }).strict()).max(50).default([]),
}).strict();

export async function adminIntelligenceRoutes(app: FastifyInstance) {
  app.post('/admin/raw-articles/:id/process', {
    preHandler: [authenticate, requirePermission('raw-articles:process')],
    schema: { tags: ['Intelligence Engine'], summary: 'Deduplica e agrupa um item descoberto', security: [{ bearerAuth: [] }], params: idParamsOpenApi },
  }, async (request) => {
    const { id } = parseInput(uuidParams, request.params);
    return { data: await processRawArticle(id) };
  });

  app.post('/admin/raw-articles/process-pending', {
    preHandler: [authenticate, requirePermission('raw-articles:process')],
    schema: { tags: ['Intelligence Engine'], summary: 'Processa um lote de itens descobertos', security: [{ bearerAuth: [] }], body: { type: 'object', additionalProperties: false, properties: { limit: { type: 'integer', minimum: 1, maximum: 100, default: 25 } } } },
  }, async (request) => {
    const body = parseInput(z.object({ limit: z.number().int().min(1).max(100).default(25) }).strict(), request.body ?? {});
    return { data: await processPendingRawArticles(body.limit) };
  });

  app.get('/admin/clusters', {
    preHandler: [authenticate, requirePermission('clusters:read')],
    schema: {
      tags: ['Intelligence Engine'], summary: 'Lista pautas agrupadas', security: [{ bearerAuth: [] }],
      querystring: { type: 'object', properties: { cursor: { type: 'string', format: 'uuid' }, limit: { type: 'integer', minimum: 1, maximum: 50 }, status: { type: 'string', enum: ['OPEN', 'MONITORING', 'RESOLVED', 'ARCHIVED'] }, topicKey: { type: 'string' } } },
    },
  }, async (request) => {
    const query = parseInput(clusterQuery, request.query);
    if (query.cursor && !(await prisma.storyCluster.findUnique({ where: { id: query.cursor }, select: { id: true } }))) throw new ApiError(400, 'INVALID_CURSOR', 'Cursor inválido');
    const rows = await prisma.storyCluster.findMany({
      where: { ...(query.status ? { status: query.status } : {}), ...(query.topicKey ? { topicKey: query.topicKey } : {}) },
      include: {
        _count: { select: { rawArticles: true, claims: true } },
        rawArticles: { select: { rawArticle: { select: { sourceId: true, status: true } } } },
      },
      orderBy: [{ lastUpdatedAt: 'desc' }, { id: 'desc' }], take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });
    const hasMore = rows.length > query.limit;
    const page = hasMore ? rows.slice(0, query.limit) : rows;
    const data = page.map(({ rawArticles, ...cluster }) => ({
      ...cluster,
      independentSourceCount: new Set(rawArticles.filter(({ rawArticle }) => rawArticle.status !== 'DUPLICATE').map(({ rawArticle }) => rawArticle.sourceId)).size,
    }));
    return { data, nextCursor: hasMore ? data.at(-1)?.id ?? null : null };
  });

  app.get('/admin/clusters/:id', {
    preHandler: [authenticate, requirePermission('clusters:read')],
    schema: { tags: ['Intelligence Engine'], summary: 'Consulta pauta, fontes, linha do tempo e afirmações', security: [{ bearerAuth: [] }], params: idParamsOpenApi },
  }, async (request) => {
    const { id } = parseInput(uuidParams, request.params);
    const cluster = await prisma.storyCluster.findUnique({
      where: { id },
      include: {
        rawArticles: {
          orderBy: { assignedAt: 'asc' },
          include: { rawArticle: { include: { source: { select: { id: true, name: true, slug: true } } } } },
        },
        claims: {
          orderBy: { createdAt: 'asc' },
          include: {
            evidence: {
              orderBy: { observedAt: 'asc' },
              include: {
                rawArticle: {
                  select: {
                    id: true, title: true, sourceUrl: true, publishedAt: true,
                    source: { select: { id: true, name: true } },
                  },
                },
              },
            },
          },
        },
      },
    });
    if (!cluster) throw new ApiError(404, 'NOT_FOUND', 'Pauta não encontrada');
    const sourceIds = new Set(cluster.rawArticles.filter(({ rawArticle }) => rawArticle.status !== 'DUPLICATE').map(({ rawArticle }) => rawArticle.sourceId));
    return { data: { ...cluster, independentSourceCount: sourceIds.size } };
  });

  app.post('/admin/clusters/:id/generate-draft', {
    preHandler: [authenticate, requirePermission('articles:write')],
    schema: { tags: ['Produção editorial'], summary: 'Gera rascunho revisável a partir de pauta e evidências aprovadas', security: [{ bearerAuth: [] }], params: idParamsOpenApi, headers: { type: 'object', required: ['idempotency-key'], properties: { 'idempotency-key': { type: 'string', minLength: 8, maxLength: 200 } } } },
  }, async (request) => {
    const { id } = parseInput(uuidParams, request.params);
    const key = parseInput(z.string().trim().min(8).max(200), request.headers['idempotency-key']);
    return generateEditorialDraft(id, currentAdmin(request).id, key);
  });

  app.patch('/admin/clusters/:id/claims/:claimId', {
    preHandler: [authenticate, requirePermission('claims:review')],
    schema: {
      tags: ['Intelligence Engine'], summary: 'Classifica afirmação após revisão editorial', security: [{ bearerAuth: [] }], params: claimParamsOpenApi,
      body: { type: 'object', required: ['classification'], additionalProperties: false, properties: { classification: { type: 'string', enum: ['OFFICIAL', 'INDEPENDENTLY_CORROBORATED', 'ATTRIBUTED', 'SPECULATIVE', 'CONFLICTING', 'UNVERIFIED'] }, evidence: { type: 'array', maxItems: 50, items: { type: 'object', required: ['rawArticleId', 'stance'], additionalProperties: false, properties: { rawArticleId: { type: 'string', format: 'uuid' }, stance: { type: 'string', enum: ['SUPPORTS', 'CONTRADICTS', 'MENTIONS'] } } } } } },
    },
  }, async (request) => {
    const { id, claimId } = parseInput(claimParams, request.params);
    const { classification, evidence: evidenceUpdates } = parseInput(claimReviewSchema, request.body);
    const actor = currentAdmin(request);
    return prisma.$transaction(async (transaction) => {
      const current = await transaction.factClaim.findFirst({ where: { id: claimId, storyClusterId: id } });
      if (!current) throw new ApiError(404, 'NOT_FOUND', 'Afirmação não encontrada nesta pauta');
      const evidenceRawArticleIds = [...new Set(evidenceUpdates.map(({ rawArticleId }) => rawArticleId))];
      if (evidenceRawArticleIds.length !== evidenceUpdates.length) throw new ApiError(400, 'DUPLICATE_EVIDENCE', 'Cada item pode aparecer uma vez na revisão');
      const linkedArticles = evidenceRawArticleIds.length ? await transaction.rawArticle.findMany({
        where: { id: { in: evidenceRawArticleIds }, clusters: { some: { storyClusterId: id } } },
        select: { id: true, title: true, contentExcerpt: true, sourceId: true, status: true, source: { select: { type: true } } },
      }) : [];
      if (linkedArticles.length !== evidenceRawArticleIds.length) throw new ApiError(400, 'INVALID_EVIDENCE', 'Vincule evidências que já pertencem a esta pauta');

      const existingEvidence = await transaction.claimEvidence.findMany({ where: { factClaimId: claimId }, select: { rawArticleId: true, stance: true } });
      const proposedEvidence = new Map(existingEvidence.map((item) => [item.rawArticleId, item.stance]));
      for (const item of evidenceUpdates) proposedEvidence.set(item.rawArticleId, item.stance);
      const evidenceById = new Map(linkedArticles.map((article) => [article.id, article]));
      const supports = [...proposedEvidence].filter(([rawArticleId, stance]) => stance === 'SUPPORTS' && evidenceById.get(rawArticleId)?.status !== 'DUPLICATE');
      const supportSources = new Set(supports.map(([rawArticleId]) => evidenceById.get(rawArticleId)?.sourceId).filter(Boolean));
      const contradictSources = new Set([...proposedEvidence].filter(([rawArticleId, stance]) => stance === 'CONTRADICTS' && evidenceById.get(rawArticleId)?.status !== 'DUPLICATE').map(([rawArticleId]) => evidenceById.get(rawArticleId)?.sourceId).filter(Boolean));
      let reviewNotice: string | null = null;
      if (classification === 'INDEPENDENTLY_CORROBORATED' && supportSources.size < 2) reviewNotice = 'A evidência foi salva, mas a alegação ficou como não verificada: faltam duas fontes independentes favoráveis.';
      if (classification === 'CONFLICTING' && ![...supportSources].some((sourceId) => [...contradictSources].some((otherId) => otherId !== sourceId))) reviewNotice = 'A evidência foi salva, mas a alegação ficou como não verificada: falta registrar posições opostas de fontes independentes.';
      if (classification === 'OFFICIAL' && !supports.some(([rawArticleId]) => evidenceById.get(rawArticleId)?.source.type === 'OFFICIAL')) reviewNotice = 'A evidência foi salva, mas a alegação ficou como não verificada: falta uma confirmação favorável de fonte oficial.';

      for (const item of evidenceUpdates) {
        const article = linkedArticles.find(({ id: articleId }) => articleId === item.rawArticleId);
        if (!article) continue;
        await transaction.claimEvidence.upsert({
          where: { factClaimId_rawArticleId: { factClaimId: claimId, rawArticleId: item.rawArticleId } },
          update: { stance: item.stance },
          create: { factClaimId: claimId, rawArticleId: item.rawArticleId, stance: item.stance, excerpt: (article.contentExcerpt || article.title).slice(0, 500) },
        });
      }

      const savedClassification = reviewNotice ? 'UNVERIFIED' : classification;
      const updated = await transaction.factClaim.update({ where: { id: claimId }, data: { classification: savedClassification }, include: { evidence: true } });
      await writeAudit(transaction, { actorId: actor.id, action: 'claim.review.updated', targetType: 'fact_claim', targetId: claimId, metadata: { clusterId: id, from: current.classification, to: savedClassification, evidenceUpdates: evidenceUpdates.length, reviewNotice } });
      return { data: { ...updated, reviewNotice } };
    });
  });
}
