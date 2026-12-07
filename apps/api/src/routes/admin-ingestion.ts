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
const workflowStartSchema = z.object({ workflowKey: z.string().trim().min(1).max(100), idempotencyKey: z.string().trim().min(8).max(200), n8nExecutionId: z.string().trim().min(1).max(160), correlationId: z.string().trim().max(160).optional(), status: z.enum(['RUNNING', 'FAILED']).default('RUNNING') }).strict();
const workflowFinishSchema = z.object({ status: z.enum(['SUCCEEDED', 'FAILED']), errorCode: z.string().trim().max(100).optional(), errorSummary: z.string().trim().max(1000).optional() }).strict();
const workflowIdSchema = z.object({ id: z.string().uuid() });

export async function adminIngestionRoutes(app: FastifyInstance) {
  app.post('/admin/workflow-executions', {
    preHandler: [authenticate, requirePermission('workflows:write')],
    schema: { tags: ['Workflows'], summary: 'Registra execução ou falha terminal do n8n', security: [{ bearerAuth: [] }] },
  }, async (request, reply) => {
    const input = parseInput(workflowStartSchema, request.body);
    const previous = await prisma.workflowExecution.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
    if (previous) {
      if (previous.workflowKey !== input.workflowKey || previous.n8nExecutionId !== input.n8nExecutionId) throw new ApiError(409, 'IDEMPOTENCY_KEY_REUSED', 'A chave de idempotência pertence a outra execução');
      return reply.code(200).send({ data: previous, reused: true });
    }
    const sameN8nExecution = await prisma.workflowExecution.findUnique({ where: { n8nExecutionId: input.n8nExecutionId } });
    if (sameN8nExecution) {
      if (sameN8nExecution.workflowKey !== input.workflowKey) throw new ApiError(409, 'WORKFLOW_EXECUTION_CONFLICT', 'O identificador do n8n já pertence a outro workflow');
      if (input.status === 'FAILED' && sameN8nExecution.status === 'RUNNING') {
        await prisma.workflowExecution.updateMany({ where: { id: sameN8nExecution.id, status: 'RUNNING' }, data: { status: 'FAILED', finishedAt: new Date(), errorCode: 'N8N_EXECUTION_FAILED', errorSummary: 'O n8n sinalizou falha na execução.' } });
      }
      return reply.code(200).send({ data: await prisma.workflowExecution.findUniqueOrThrow({ where: { id: sameN8nExecution.id } }), reused: true });
    }
    const data = await prisma.workflowExecution.create({ data: { workflowKey: input.workflowKey, idempotencyKey: input.idempotencyKey, n8nExecutionId: input.n8nExecutionId, correlationId: input.correlationId || input.n8nExecutionId, status: input.status, ...(input.status === 'FAILED' ? { finishedAt: new Date(), errorCode: 'N8N_EXECUTION_FAILED', errorSummary: 'O n8n sinalizou falha na execução.' } : {}) } });
    return reply.code(201).send({ data, reused: false });
  });

  app.patch('/admin/workflow-executions/:id', {
    preHandler: [authenticate, requirePermission('workflows:write')],
    schema: { tags: ['Workflows'], summary: 'Finaliza execução de workflow com resultado sanitizado', security: [{ bearerAuth: [] }], params: { type: 'object', required: ['id'], properties: { id: { type: 'string', format: 'uuid' } } } },
  }, async (request) => {
    const { id } = parseInput(workflowIdSchema, request.params);
    const input = parseInput(workflowFinishSchema, request.body);
    const changed = await prisma.workflowExecution.updateMany({ where: { id, status: 'RUNNING' }, data: { status: input.status, finishedAt: new Date(), errorCode: input.status === 'FAILED' ? input.errorCode ?? 'N8N_EXECUTION_FAILED' : null, errorSummary: input.status === 'FAILED' ? input.errorSummary ?? 'O n8n sinalizou falha na execução.' : null } });
    if (!changed.count) {
      const existing = await prisma.workflowExecution.findUnique({ where: { id } });
      if (!existing) throw new ApiError(404, 'NOT_FOUND', 'Execução não encontrada');
      if (existing.status === input.status) return { data: existing, reused: true };
      throw new ApiError(409, 'INVALID_STATE', 'A execução já foi finalizada com outro resultado');
    }
    return { data: await prisma.workflowExecution.findUniqueOrThrow({ where: { id } }), reused: false };
  });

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
