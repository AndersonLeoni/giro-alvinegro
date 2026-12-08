import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { prisma } from '@giro-alvinegro/database';
import { z } from 'zod';
import { ApiError } from '../lib/errors.js';
import { paginationSchema, parseInput } from '../lib/validation.js';
import { authenticate, currentAdmin, requirePermission } from '../plugins/auth.js';
import { writeAudit } from '../services/audit.js';

const articleSlug = z.string().trim().min(2).max(220).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const createSchema = z.object({
  slug: articleSlug.optional(),
  title: z.string().trim().min(5).max(240),
  subtitle: z.string().trim().max(2000).optional(),
  summary: z.string().trim().max(3000).optional(),
  content: z.string().max(100_000).default(''),
  categoryId: z.string().uuid(),
}).strict();

const updateSchema = z.object({
  slug: articleSlug.optional(),
  title: z.string().trim().min(5).max(240).optional(),
  subtitle: z.string().trim().max(2000).nullable().optional(),
  summary: z.string().trim().max(3000).nullable().optional(),
  content: z.string().max(100_000).optional(),
  categoryId: z.string().uuid().optional(),
  heroMediaId: z.string().uuid().nullable().optional(),
  correctionReason: z.string().trim().min(10).max(1000).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'Informe pelo menos um campo para atualizar.');

const scheduleSchema = z.object({ scheduledAt: z.string().datetime({ offset: true }) }).strict();

const listSchema = paginationSchema.extend({
  status: z.enum(['DRAFT', 'EVALUATING', 'QUEUED', 'QUARANTINED', 'SCHEDULED', 'PUBLISHED', 'RETRACTED']).optional(),
  categoryId: z.string().uuid().optional(),
});

const idempotencyHeaderSchema = z.string().trim().min(8).max(200);

function articleTag(version: number) {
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
  reply.header('ETag', articleTag(version));
}

function slugify(title: string) {
  const normalized = title
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 220)
    .replace(/-$/g, '');
  return normalized || 'materia';
}

const idParamsOpenApi = { type: 'object', required: ['id'], properties: { id: { type: 'string', format: 'uuid' } } };
const ifMatchHeaderOpenApi = { type: 'object', required: ['if-match'], properties: { 'if-match': { type: 'string', description: 'ETag obtido na leitura anterior.' } } };
const idempotencyHeaderOpenApi = { type: 'object', required: ['idempotency-key'], properties: { 'idempotency-key': { type: 'string', minLength: 8, maxLength: 200 } } };

export async function adminArticleRoutes(app: FastifyInstance) {
  app.get('/admin/articles', {
    preHandler: [authenticate, requirePermission('articles:read')],
    schema: {
      tags: ['Administração · matérias'], summary: 'Lista matérias administrativas', security: [{ bearerAuth: [] }],
      querystring: { type: 'object', properties: { cursor: { type: 'string', format: 'uuid' }, limit: { type: 'integer', minimum: 1, maximum: 50 }, status: { type: 'string' }, categoryId: { type: 'string', format: 'uuid' } } },
    },
  }, async (request) => {
    const query = parseInput(listSchema, request.query);
    if (query.cursor && !(await prisma.article.findUnique({ where: { id: query.cursor }, select: { id: true } }))) {
      throw new ApiError(400, 'INVALID_CURSOR', 'Cursor inválido');
    }
    const rows = await prisma.article.findMany({
      where: { ...(query.status ? { status: query.status } : {}), ...(query.categoryId ? { categoryId: query.categoryId } : {}) },
      include: { category: { select: { id: true, slug: true, name: true } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });
    const hasMore = rows.length > query.limit;
    const data = hasMore ? rows.slice(0, query.limit) : rows;
    return { data, nextCursor: hasMore ? data.at(-1)?.id ?? null : null };
  });

  app.post('/admin/articles', {
    preHandler: [authenticate, requirePermission('articles:write')],
    schema: {
      tags: ['Administração · matérias'], summary: 'Cria um rascunho editorial', security: [{ bearerAuth: [] }],
      body: { type: 'object', required: ['title', 'categoryId'], additionalProperties: false, properties: { slug: { type: 'string' }, title: { type: 'string', minLength: 5, maxLength: 240 }, subtitle: { type: 'string' }, summary: { type: 'string' }, content: { type: 'string' }, categoryId: { type: 'string', format: 'uuid' } } },
    },
  }, async (request, reply) => {
    const body = parseInput(createSchema, request.body);
    const actor = currentAdmin(request);
    const category = await prisma.category.findFirst({ where: { id: body.categoryId, isActive: true }, select: { id: true } });
    if (!category) throw new ApiError(404, 'CATEGORY_NOT_FOUND', 'Editoria ativa não encontrada');

    const article = await prisma.$transaction(async (transaction) => {
      const created = await transaction.article.create({
        data: {
          slug: body.slug ?? slugify(body.title),
          title: body.title,
          subtitle: body.subtitle,
          summary: body.summary,
          content: body.content,
          categoryId: body.categoryId,
          status: 'DRAFT',
          version: 1,
        },
        include: { category: { select: { id: true, slug: true, name: true } } },
      });
      await transaction.articleVersion.create({
        data: { articleId: created.id, version: 1, title: created.title, subtitle: created.subtitle, summary: created.summary, content: created.content, changeReason: 'Criação do rascunho', authorId: actor.id },
      });
      await writeAudit(transaction, { actorId: actor.id, action: 'article.draft.created', targetType: 'article', targetId: created.id, metadata: { slug: created.slug, categoryId: created.categoryId } });
      return created;
    });
    setEtag(reply, article.version);
    return reply.code(201).send({ data: article });
  });

  app.get('/admin/articles/:id', {
    preHandler: [authenticate, requirePermission('articles:read')],
    schema: { tags: ['Administração · matérias'], summary: 'Consulta uma matéria e seu histórico recente', security: [{ bearerAuth: [] }], params: idParamsOpenApi },
  }, async (request, reply) => {
    const article = await prisma.article.findUnique({
      where: { id: idParam(request) },
      include: {
        category: { select: { id: true, slug: true, name: true } },
        versions: { orderBy: { version: 'desc' }, take: 10 },
      },
    });
    if (!article) throw new ApiError(404, 'NOT_FOUND', 'Matéria não encontrada');
    setEtag(reply, article.version);
    return { data: article };
  });

  app.patch('/admin/articles/:id', {
    preHandler: [authenticate, requirePermission('articles:write')],
    schema: {
      tags: ['Administração · matérias'], summary: 'Edita um rascunho ou corrige uma matéria publicada com histórico', security: [{ bearerAuth: [] }], params: idParamsOpenApi, headers: ifMatchHeaderOpenApi,
      body: { type: 'object', additionalProperties: false, properties: { slug: { type: 'string' }, title: { type: 'string', minLength: 5, maxLength: 240 }, subtitle: { type: ['string', 'null'] }, summary: { type: ['string', 'null'] }, content: { type: 'string' }, categoryId: { type: 'string', format: 'uuid' }, heroMediaId: { type: ['string', 'null'], format: 'uuid' }, correctionReason: { type: 'string', minLength: 10, maxLength: 1000 } } },
    },
  }, async (request, reply) => {
    const id = idParam(request);
    const expected = expectedVersion(request);
    const body = parseInput(updateSchema, request.body);
    const actor = currentAdmin(request);
    if (body.categoryId) {
      const category = await prisma.category.findFirst({ where: { id: body.categoryId, isActive: true }, select: { id: true } });
      if (!category) throw new ApiError(404, 'CATEGORY_NOT_FOUND', 'Editoria ativa não encontrada');
    }
    if (body.heroMediaId) {
      const media = await prisma.mediaAsset.findUnique({ where: { id: body.heroMediaId }, select: { id: true, publicUrl: true, licenseType: true } });
      if (!media || !media.publicUrl || media.licenseType === 'UNKNOWN') throw new ApiError(409, 'MEDIA_NOT_READY', 'A imagem precisa ter URL pública e direitos de uso registrados antes de ser vinculada');
    }

    const article = await prisma.$transaction(async (transaction) => {
      const current = await transaction.article.findUnique({ where: { id } });
      if (!current) throw new ApiError(404, 'NOT_FOUND', 'Matéria não encontrada');
      const isCorrection = current.status === 'PUBLISHED';
      if (current.status !== 'DRAFT' && !isCorrection) throw new ApiError(409, 'INVALID_STATE', 'Somente rascunhos e matérias publicadas podem ser alterados');
      if (isCorrection && !body.correctionReason) throw new ApiError(400, 'CORRECTION_REASON_REQUIRED', 'Informe o motivo da correção da matéria publicada');
      if (current.version !== expected) throw new ApiError(412, 'PRECONDITION_FAILED', 'A matéria foi alterada; atualize os dados e tente novamente');
      const { correctionReason, ...changes } = body;
      const changed = await transaction.article.updateMany({ where: { id, version: expected, status: current.status }, data: { ...changes, version: { increment: 1 } } });
      if (changed.count !== 1) throw new ApiError(412, 'PRECONDITION_FAILED', 'A matéria foi alterada; atualize os dados e tente novamente');
      const updated = await transaction.article.findUniqueOrThrow({ where: { id }, include: { category: { select: { id: true, slug: true, name: true } } } });
      const lastVersion = await transaction.articleVersion.aggregate({ where: { articleId: id }, _max: { version: true } });
      await transaction.articleVersion.create({
        data: { articleId: id, version: (lastVersion._max.version ?? 0) + 1, title: updated.title, subtitle: updated.subtitle, summary: updated.summary, content: updated.content, changeReason: isCorrection ? correctionReason : 'Edição de rascunho', authorId: actor.id },
      });
      await writeAudit(transaction, { actorId: actor.id, action: isCorrection ? 'article.corrected' : 'article.draft.updated', targetType: 'article', targetId: id, metadata: { fields: Object.keys(changes).join(','), reason: correctionReason ?? null } });
      return updated;
    });
    setEtag(reply, article.version);
    return { data: article };
  });

  app.post('/admin/articles/:id/schedule', {
    preHandler: [authenticate, requirePermission('articles:publish')],
    schema: { tags: ['Administração · matérias'], summary: 'Agenda uma matéria aprovada para publicação', security: [{ bearerAuth: [] }], params: idParamsOpenApi, headers: { type: 'object', required: ['idempotency-key', 'if-match'], properties: { 'idempotency-key': { type: 'string', minLength: 8, maxLength: 200 }, 'if-match': { type: 'string', description: 'ETag obtido na leitura anterior.' } } }, body: { type: 'object', required: ['scheduledAt'], additionalProperties: false, properties: { scheduledAt: { type: 'string', format: 'date-time' } } } },
  }, async (request, reply) => {
    const id = idParam(request);
    const key = parseInput(idempotencyHeaderSchema, request.headers['idempotency-key']);
    const expected = expectedVersion(request);
    const body = parseInput(scheduleSchema, request.body);
    const scheduledAt = new Date(body.scheduledAt);
    if (scheduledAt.getTime() <= Date.now()) throw new ApiError(400, 'INVALID_SCHEDULE_TIME', 'O horário agendado precisa estar no futuro');
    const actor = currentAdmin(request);

    const previous = await prisma.auditLog.findUnique({ where: { idempotencyKey: key } });
    if (previous) {
      if (previous.targetType !== 'article' || previous.targetId !== id || previous.action !== 'article.scheduled') throw new ApiError(409, 'IDEMPOTENCY_KEY_REUSED', 'A chave de idempotência já foi usada em outra ação');
      const previousMetadata = previous.metadata as { scheduledAt?: string } | null;
      if (previousMetadata?.scheduledAt !== scheduledAt.toISOString()) throw new ApiError(409, 'IDEMPOTENCY_KEY_REUSED', 'A chave de idempotência já foi usada com outro horário');
      const existing = await prisma.article.findUnique({ where: { id } });
      if (!existing || existing.status !== 'SCHEDULED') throw new ApiError(409, 'INVALID_STATE', 'O agendamento foi alterado após a solicitação');
      setEtag(reply, existing.version);
      return { data: { id: existing.id, slug: existing.slug, status: existing.status, scheduledAt: existing.scheduledAt, version: existing.version } };
    }

    const article = await prisma.$transaction(async (transaction) => {
      const current = await transaction.article.findUnique({ where: { id }, include: { evaluations: { orderBy: { createdAt: 'desc' }, take: 1 }, sources: { include: { rawArticle: { select: { sourceId: true, status: true } } } }, heroMedia: { select: { publicUrl: true, licenseType: true } } } });
      if (!current) throw new ApiError(404, 'NOT_FOUND', 'Matéria não encontrada');
      if (current.status !== 'QUEUED') throw new ApiError(409, 'INVALID_STATE', 'A matéria precisa estar na fila editorial para ser agendada');
      if (current.version !== expected) throw new ApiError(412, 'PRECONDITION_FAILED', 'A matéria foi alterada; atualize os dados e tente novamente');
      const evaluation = current.evaluations[0];
      if (!evaluation || evaluation.decision !== 'ELIGIBLE' || evaluation.totalScore < 85) throw new ApiError(409, 'EDITORIAL_GATE_BLOCKED', 'A avaliação editorial não liberou o agendamento');
      const independentSourceCount = new Set(current.sources.filter(({ rawArticle }) => rawArticle.status !== 'DUPLICATE').map(({ rawArticle }) => rawArticle.sourceId)).size;
      if (independentSourceCount < 2) throw new ApiError(409, 'INSUFFICIENT_SOURCES', 'O agendamento exige evidências de pelo menos duas fontes independentes');
      if (!current.heroMedia?.publicUrl || current.heroMedia.licenseType === 'UNKNOWN') throw new ApiError(409, 'ARTICLE_IMAGE_REQUIRED', 'Vincule uma foto autorizada ou arte editorial própria antes de agendar a matéria');
      const changed = await transaction.article.updateMany({ where: { id, version: expected, status: 'QUEUED' }, data: { status: 'SCHEDULED', scheduledAt, version: { increment: 1 } } });
      if (changed.count !== 1) throw new ApiError(409, 'INVALID_STATE', 'A matéria foi alterada por outra operação');
      const updated = await transaction.article.findUniqueOrThrow({ where: { id } });
      await writeAudit(transaction, { actorId: actor.id, action: 'article.scheduled', targetType: 'article', targetId: id, idempotencyKey: key, metadata: { scheduledAt: scheduledAt.toISOString(), score: evaluation.totalScore, sourceCount: independentSourceCount } });
      return updated;
    });
    setEtag(reply, article.version);
    return { data: { id: article.id, slug: article.slug, status: article.status, scheduledAt: article.scheduledAt, version: article.version } };
  });

  app.post('/admin/articles/:id/publish', {
    preHandler: [authenticate, requirePermission('articles:publish')],
    schema: { tags: ['Administração · matérias'], summary: 'Publica uma matéria aprovada de forma idempotente', security: [{ bearerAuth: [] }], params: idParamsOpenApi, headers: idempotencyHeaderOpenApi },
  }, async (request) => {
    const id = idParam(request);
    const key = parseInput(idempotencyHeaderSchema, request.headers['idempotency-key']);
    const actor = currentAdmin(request);
    const previous = await prisma.auditLog.findUnique({ where: { idempotencyKey: key } });
    if (previous) {
      if (previous.targetType !== 'article' || previous.targetId !== id || previous.action !== 'article.published') {
        throw new ApiError(409, 'IDEMPOTENCY_KEY_REUSED', 'A chave de idempotência já foi usada em outra ação');
      }
      const existing = await prisma.article.findUnique({ where: { id } });
      if (!existing || existing.status !== 'PUBLISHED') throw new ApiError(409, 'INVALID_STATE', 'O estado da matéria mudou após a publicação');
      return { data: { id: existing.id, slug: existing.slug, status: existing.status, publishedAt: existing.publishedAt, version: existing.version } };
    }

    const article = await prisma.$transaction(async (transaction) => {
      const current = await transaction.article.findUnique({
        where: { id },
        include: {
          evaluations: { orderBy: { createdAt: 'desc' }, take: 1 },
          sources: { include: { rawArticle: { select: { sourceId: true, status: true } } } },
          heroMedia: { select: { publicUrl: true, licenseType: true } },
        },
      });
      if (!current) throw new ApiError(404, 'NOT_FOUND', 'Matéria não encontrada');
      if (current.status !== 'QUEUED') throw new ApiError(409, 'INVALID_STATE', 'A matéria precisa estar na fila editorial antes da publicação');
      const evaluation = current.evaluations[0];
      if (!evaluation || evaluation.decision !== 'ELIGIBLE' || evaluation.totalScore < 85) {
        throw new ApiError(409, 'EDITORIAL_GATE_BLOCKED', 'A avaliação editorial não liberou a publicação');
      }
      const independentSourceCount = new Set(current.sources.filter(({ rawArticle }) => rawArticle.status !== 'DUPLICATE').map(({ rawArticle }) => rawArticle.sourceId)).size;
      if (independentSourceCount < 2) {
        throw new ApiError(409, 'INSUFFICIENT_SOURCES', 'A publicação exige evidências de pelo menos duas fontes independentes');
      }
      if (!current.heroMedia?.publicUrl || current.heroMedia.licenseType === 'UNKNOWN') {
        throw new ApiError(409, 'ARTICLE_IMAGE_REQUIRED', 'Vincule uma foto autorizada ou arte editorial própria antes de publicar a matéria');
      }

      const publishedAt = new Date();
      const changed = await transaction.article.updateMany({
        where: { id, version: current.version, status: 'QUEUED' },
        data: { status: 'PUBLISHED', publishedAt, version: { increment: 1 } },
      });
      if (changed.count !== 1) throw new ApiError(409, 'INVALID_STATE', 'A matéria já foi alterada por outra operação');
      const updated = await transaction.article.findUniqueOrThrow({ where: { id } });
      await writeAudit(transaction, { actorId: actor.id, action: 'article.published', targetType: 'article', targetId: id, idempotencyKey: key, metadata: { score: evaluation.totalScore, sourceCount: independentSourceCount } });
      return updated;
    });
    return { data: { id: article.id, slug: article.slug, status: article.status, publishedAt: article.publishedAt, version: article.version } };
  });

  app.post('/admin/articles/:id/retract', {
    preHandler: [authenticate, requirePermission('articles:publish')],
    schema: { tags: ['Administração · matérias'], summary: 'Retira matéria publicada com motivo e chave de idempotência', security: [{ bearerAuth: [] }], params: idParamsOpenApi, headers: idempotencyHeaderOpenApi, body: { type: 'object', required: ['reason'], additionalProperties: false, properties: { reason: { type: 'string', minLength: 10, maxLength: 1000 } } } },
  }, async (request) => {
    const id = idParam(request);
    const key = parseInput(idempotencyHeaderSchema, request.headers['idempotency-key']);
    const { reason } = parseInput(z.object({ reason: z.string().trim().min(10).max(1000) }).strict(), request.body);
    const actor = currentAdmin(request);
    const previous = await prisma.auditLog.findUnique({ where: { idempotencyKey: key } });
    if (previous) {
      if (previous.targetType !== 'article' || previous.targetId !== id || previous.action !== 'article.retracted') throw new ApiError(409, 'IDEMPOTENCY_KEY_REUSED', 'A chave de idempotência já foi usada em outra ação');
      const existing = await prisma.article.findUnique({ where: { id }, select: { id: true, slug: true, status: true, version: true } });
      if (!existing || existing.status !== 'RETRACTED') throw new ApiError(409, 'INVALID_STATE', 'O estado da matéria mudou após a retirada');
      return { data: existing };
    }
    const article = await prisma.$transaction(async (transaction) => {
      const current = await transaction.article.findUnique({ where: { id } });
      if (!current) throw new ApiError(404, 'NOT_FOUND', 'Matéria não encontrada');
      if (current.status !== 'PUBLISHED') throw new ApiError(409, 'INVALID_STATE', 'Somente matérias publicadas podem ser retiradas');
      const changed = await transaction.article.updateMany({ where: { id, version: current.version, status: 'PUBLISHED' }, data: { status: 'RETRACTED', version: { increment: 1 } } });
      if (changed.count !== 1) throw new ApiError(409, 'INVALID_STATE', 'A matéria foi alterada por outra operação');
      const updated = await transaction.article.findUniqueOrThrow({ where: { id }, select: { id: true, slug: true, status: true, version: true } });
      await writeAudit(transaction, { actorId: actor.id, action: 'article.retracted', targetType: 'article', targetId: id, idempotencyKey: key, metadata: { reason } });
      return updated;
    });
    return { data: article };
  });
}
