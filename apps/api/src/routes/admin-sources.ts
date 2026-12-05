import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { prisma } from '@giro-alvinegro/database';
import { z } from 'zod';
import { ApiError } from '../lib/errors.js';
import { paginationSchema, parseInput } from '../lib/validation.js';
import { authenticate, currentAdmin, requirePermission } from '../plugins/auth.js';
import { writeAudit } from '../services/audit.js';
import { ingestRssSource } from '../services/rss-ingestion.js';

const slugSchema = z.string().trim().min(2).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const baseUrlSchema = z.string().trim().url().refine((value) => {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password && !url.hash;
  } catch {
    return false;
  }
}, 'Use uma URL HTTP(S) sem credenciais ou fragmentos.');

const sourceCreateSchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(2).max(160),
  baseUrl: baseUrlSchema,
  type: z.enum(['RSS', 'API', 'WEBSITE', 'OFFICIAL']),
  isActive: z.boolean().default(false),
  fetchIntervalMinutes: z.number().int().min(1).max(1440).default(5),
  trustWeight: z.number().int().min(0).max(100).default(50),
}).strict();

const sourceUpdateSchema = z.object({
  slug: slugSchema.optional(),
  name: z.string().trim().min(2).max(160).optional(),
  baseUrl: baseUrlSchema.optional(),
  type: z.enum(['RSS', 'API', 'WEBSITE', 'OFFICIAL']).optional(),
  isActive: z.boolean().optional(),
  fetchIntervalMinutes: z.number().int().min(1).max(1440).optional(),
  trustWeight: z.number().int().min(0).max(100).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'Informe pelo menos um campo para atualizar.');

const sourceQuerySchema = paginationSchema.extend({
  isActive: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
  type: z.enum(['RSS', 'API', 'WEBSITE', 'OFFICIAL']).optional(),
});

function sourceTag(version: number) {
  return `"${version}"`;
}

function expectedVersion(request: FastifyRequest) {
  const header = request.headers['if-match'];
  if (typeof header !== 'string') throw new ApiError(428, 'PRECONDITION_REQUIRED', 'Envie o ETag atual no cabeçalho If-Match');
  const match = /^"([1-9]\d*)"$/.exec(header);
  if (!match) throw new ApiError(400, 'INVALID_ETAG', 'O cabeçalho If-Match não é válido');
  return Number(match[1]);
}

function idParam(request: FastifyRequest) {
  return parseInput(z.object({ id: z.string().uuid() }), request.params).id;
}

function setEtag(reply: FastifyReply, version: number) {
  reply.header('ETag', sourceTag(version));
}

const idParamsOpenApi = { type: 'object', required: ['id'], properties: { id: { type: 'string', format: 'uuid' } } };
const ifMatchHeaderOpenApi = { type: 'object', required: ['if-match'], properties: { 'if-match': { type: 'string', description: 'ETag obtido na leitura anterior.' } } };
const idempotencyHeaderOpenApi = { type: 'object', required: ['idempotency-key'], properties: { 'idempotency-key': { type: 'string', minLength: 8, maxLength: 200 } } };

export async function adminSourceRoutes(app: FastifyInstance) {
  app.get('/admin/sources', {
    preHandler: [authenticate, requirePermission('sources:read')],
    schema: {
      tags: ['Administração · fontes'],
      summary: 'Lista fontes cadastradas',
      security: [{ bearerAuth: [] }],
      querystring: { type: 'object', properties: { cursor: { type: 'string', format: 'uuid' }, limit: { type: 'integer', minimum: 1, maximum: 50 }, isActive: { type: 'boolean' }, type: { type: 'string', enum: ['RSS', 'API', 'WEBSITE', 'OFFICIAL'] } } },
    },
  }, async (request) => {
    const query = parseInput(sourceQuerySchema, request.query);
    if (query.cursor && !(await prisma.source.findUnique({ where: { id: query.cursor }, select: { id: true } }))) {
      throw new ApiError(400, 'INVALID_CURSOR', 'Cursor inválido');
    }
    const rows = await prisma.source.findMany({
      where: { ...(query.isActive === undefined ? {} : { isActive: query.isActive }), ...(query.type ? { type: query.type } : {}) },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });
    const hasMore = rows.length > query.limit;
    const data = hasMore ? rows.slice(0, query.limit) : rows;
    return { data, nextCursor: hasMore ? data.at(-1)?.id ?? null : null };
  });

  app.post('/admin/sources', {
    preHandler: [authenticate, requirePermission('sources:write')],
    schema: {
      tags: ['Administração · fontes'],
      summary: 'Cadastra uma fonte, inativa por padrão',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object', required: ['slug', 'name', 'baseUrl', 'type'], additionalProperties: false,
        properties: { slug: { type: 'string' }, name: { type: 'string' }, baseUrl: { type: 'string', format: 'uri' }, type: { type: 'string', enum: ['RSS', 'API', 'WEBSITE', 'OFFICIAL'] }, isActive: { type: 'boolean', default: false }, fetchIntervalMinutes: { type: 'integer', minimum: 1, maximum: 1440, default: 5 }, trustWeight: { type: 'integer', minimum: 0, maximum: 100, default: 50 } },
      },
    },
  }, async (request, reply) => {
    const body = parseInput(sourceCreateSchema, request.body);
    const actor = currentAdmin(request);
    const data = await prisma.$transaction(async (transaction) => {
      const source = await transaction.source.create({ data: body });
      await writeAudit(transaction, { actorId: actor.id, action: 'source.created', targetType: 'source', targetId: source.id, metadata: { slug: source.slug, isActive: source.isActive } });
      return source;
    });
    setEtag(reply, data.version);
    return reply.code(201).send({ data });
  });

  app.get('/admin/sources/:id', {
    preHandler: [authenticate, requirePermission('sources:read')],
    schema: { tags: ['Administração · fontes'], summary: 'Consulta uma fonte e seu ETag', security: [{ bearerAuth: [] }], params: idParamsOpenApi },
  }, async (request, reply) => {
    const source = await prisma.source.findUnique({ where: { id: idParam(request) } });
    if (!source) throw new ApiError(404, 'NOT_FOUND', 'Fonte não encontrada');
    setEtag(reply, source.version);
    return { data: source };
  });

  app.patch('/admin/sources/:id', {
    preHandler: [authenticate, requirePermission('sources:write')],
    schema: { tags: ['Administração · fontes'], summary: 'Atualiza uma fonte com controle de concorrência', security: [{ bearerAuth: [] }], params: idParamsOpenApi, headers: ifMatchHeaderOpenApi, body: { type: 'object', additionalProperties: false, properties: { slug: { type: 'string' }, name: { type: 'string' }, baseUrl: { type: 'string', format: 'uri' }, type: { type: 'string', enum: ['RSS', 'API', 'WEBSITE', 'OFFICIAL'] }, isActive: { type: 'boolean' }, fetchIntervalMinutes: { type: 'integer', minimum: 1, maximum: 1440 }, trustWeight: { type: 'integer', minimum: 0, maximum: 100 } } } },
  }, async (request, reply) => {
    const id = idParam(request);
    const expected = expectedVersion(request);
    const body = parseInput(sourceUpdateSchema, request.body);
    const actor = currentAdmin(request);
    const source = await prisma.$transaction(async (transaction) => {
      const current = await transaction.source.findUnique({ where: { id } });
      if (!current) throw new ApiError(404, 'NOT_FOUND', 'Fonte não encontrada');
      if (current.version !== expected) throw new ApiError(412, 'PRECONDITION_FAILED', 'A fonte foi alterada; atualize os dados e tente novamente');
      const changed = await transaction.source.updateMany({ where: { id, version: expected }, data: { ...body, version: { increment: 1 } } });
      if (changed.count !== 1) throw new ApiError(412, 'PRECONDITION_FAILED', 'A fonte foi alterada; atualize os dados e tente novamente');
      const updated = await transaction.source.findUniqueOrThrow({ where: { id } });
      await writeAudit(transaction, { actorId: actor.id, action: 'source.updated', targetType: 'source', targetId: id, metadata: { fields: Object.keys(body).join(',') } });
      return updated;
    });
    setEtag(reply, source.version);
    return { data: source };
  });

  app.delete('/admin/sources/:id', {
    preHandler: [authenticate, requirePermission('sources:write')],
    schema: { tags: ['Administração · fontes'], summary: 'Desativa uma fonte sem apagar seu histórico', security: [{ bearerAuth: [] }], params: idParamsOpenApi, headers: ifMatchHeaderOpenApi },
  }, async (request, reply) => {
    const id = idParam(request);
    const expected = expectedVersion(request);
    const actor = currentAdmin(request);
    const source = await prisma.$transaction(async (transaction) => {
      const current = await transaction.source.findUnique({ where: { id } });
      if (!current) throw new ApiError(404, 'NOT_FOUND', 'Fonte não encontrada');
      if (current.version !== expected) throw new ApiError(412, 'PRECONDITION_FAILED', 'A fonte foi alterada; atualize os dados e tente novamente');
      const changed = await transaction.source.updateMany({ where: { id, version: expected }, data: { isActive: false, version: { increment: 1 } } });
      if (changed.count !== 1) throw new ApiError(412, 'PRECONDITION_FAILED', 'A fonte foi alterada; atualize os dados e tente novamente');
      const updated = await transaction.source.findUniqueOrThrow({ where: { id } });
      await writeAudit(transaction, { actorId: actor.id, action: 'source.deactivated', targetType: 'source', targetId: id, metadata: { slug: current.slug } });
      return updated;
    });
    setEtag(reply, source.version);
    return { data: source };
  });

  app.post('/admin/sources/:id/fetch', {
    preHandler: [authenticate, requirePermission('sources:fetch')],
    schema: { tags: ['Ingestão'], summary: 'Coleta agora um feed RSS ativo', security: [{ bearerAuth: [] }], params: idParamsOpenApi, headers: idempotencyHeaderOpenApi },
  }, async (request, reply) => {
    const id = idParam(request);
    const key = request.headers['idempotency-key'];
    if (typeof key !== 'string' || key.trim().length < 8 || key.length > 200) throw new ApiError(400, 'INVALID_IDEMPOTENCY_KEY', 'Envie Idempotency-Key com 8 a 200 caracteres');
    const result = await ingestRssSource(id, key.trim());
    return reply.code(200).send({ data: result });
  });
}
