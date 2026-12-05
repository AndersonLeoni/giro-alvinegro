import type { FastifyInstance } from 'fastify';
import { prisma } from '@giro-alvinegro/database';
import { z } from 'zod';
import { ApiError } from '../lib/errors.js';
import { paginationSchema, parseInput } from '../lib/validation.js';
import { authenticate, requirePermission } from '../plugins/auth.js';

const rawArticleQuery = paginationSchema.extend({
  sourceId: z.string().uuid().optional(),
  status: z.enum(['DISCOVERED', 'NORMALIZED', 'ASSIGNED', 'DUPLICATE', 'REJECTED', 'QUARANTINED']).optional(),
});
const fetchQuery = paginationSchema.extend({ sourceId: z.string().uuid().optional(), status: z.enum(['RUNNING', 'SUCCEEDED', 'PARTIAL', 'FAILED']).optional() });
const workflowQuery = paginationSchema.extend({ workflowKey: z.string().trim().min(1).max(100).optional(), status: z.enum(['RUNNING', 'SUCCEEDED', 'FAILED', 'WAITING', 'RETRYING', 'CANCELLED']).optional() });

export async function adminIngestionRoutes(app: FastifyInstance) {
  app.get('/admin/raw-articles', {
    preHandler: [authenticate, requirePermission('raw-articles:read')],
    schema: {
      tags: ['Ingestão'], summary: 'Lista itens descobertos sem expor texto integral', security: [{ bearerAuth: [] }],
      querystring: { type: 'object', properties: { cursor: { type: 'string', format: 'uuid' }, limit: { type: 'integer', minimum: 1, maximum: 50 }, sourceId: { type: 'string', format: 'uuid' }, status: { type: 'string', enum: ['DISCOVERED', 'NORMALIZED', 'ASSIGNED', 'DUPLICATE', 'REJECTED', 'QUARANTINED'] } } },
    },
  }, async (request) => {
    const query = parseInput(rawArticleQuery, request.query);
    if (query.cursor && !(await prisma.rawArticle.findUnique({ where: { id: query.cursor }, select: { id: true } }))) throw new ApiError(400, 'INVALID_CURSOR', 'Cursor inválido');
    const rows = await prisma.rawArticle.findMany({
      where: { ...(query.sourceId ? { sourceId: query.sourceId } : {}), ...(query.status ? { status: query.status } : {}) },
      include: { source: { select: { id: true, name: true, slug: true, baseUrl: true } } },
      orderBy: [{ fetchedAt: 'desc' }, { id: 'desc' }], take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });
    const hasMore = rows.length > query.limit;
    const data = (hasMore ? rows.slice(0, query.limit) : rows).map(({ contentExcerpt, ...item }) => ({ ...item, contentExcerpt }));
    return { data, nextCursor: hasMore ? data.at(-1)?.id ?? null : null };
  });

  app.get('/admin/workflow-executions', {
    preHandler: [authenticate, requirePermission('workflows:read')],
    schema: {
      tags: ['Workflows'], summary: 'Lista execuções do orquestrador', security: [{ bearerAuth: [] }],
      querystring: { type: 'object', properties: { cursor: { type: 'string', format: 'uuid' }, limit: { type: 'integer', minimum: 1, maximum: 50 }, workflowKey: { type: 'string' }, status: { type: 'string', enum: ['RUNNING', 'SUCCEEDED', 'FAILED', 'WAITING', 'RETRYING', 'CANCELLED'] } } },
    },
  }, async (request) => {
    const query = parseInput(workflowQuery, request.query);
    if (query.cursor && !(await prisma.workflowExecution.findUnique({ where: { id: query.cursor }, select: { id: true } }))) throw new ApiError(400, 'INVALID_CURSOR', 'Cursor inválido');
    const rows = await prisma.workflowExecution.findMany({
      where: { ...(query.workflowKey ? { workflowKey: query.workflowKey } : {}), ...(query.status ? { status: query.status } : {}) },
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }], take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });
    const hasMore = rows.length > query.limit;
    const data = hasMore ? rows.slice(0, query.limit) : rows;
    return { data, nextCursor: hasMore ? data.at(-1)?.id ?? null : null };
  });

  app.get('/admin/source-fetches', {
    preHandler: [authenticate, requirePermission('sources:read')],
    schema: {
      tags: ['Ingestão'], summary: 'Lista tentativas e resultados de coleta RSS', security: [{ bearerAuth: [] }],
      querystring: { type: 'object', properties: { cursor: { type: 'string', format: 'uuid' }, limit: { type: 'integer', minimum: 1, maximum: 50 }, sourceId: { type: 'string', format: 'uuid' }, status: { type: 'string', enum: ['RUNNING', 'SUCCEEDED', 'PARTIAL', 'FAILED'] } } },
    },
  }, async (request) => {
    const query = parseInput(fetchQuery, request.query);
    if (query.cursor && !(await prisma.sourceFetch.findUnique({ where: { id: query.cursor }, select: { id: true } }))) throw new ApiError(400, 'INVALID_CURSOR', 'Cursor inválido');
    const rows = await prisma.sourceFetch.findMany({
      where: { ...(query.sourceId ? { sourceId: query.sourceId } : {}), ...(query.status ? { status: query.status } : {}) },
      include: { source: { select: { id: true, name: true, slug: true } } },
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }], take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });
    const hasMore = rows.length > query.limit;
    const data = hasMore ? rows.slice(0, query.limit) : rows;
    return { data, nextCursor: hasMore ? data.at(-1)?.id ?? null : null };
  });
}
