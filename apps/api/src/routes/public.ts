import type { FastifyInstance } from 'fastify';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { prisma } from '@giro-alvinegro/database';
import { ApiError } from '../lib/errors.js';
import { paginationSchema, parseInput } from '../lib/validation.js';
import { z } from 'zod';
import { environment } from '../config.js';

const shareEventSchema = z.object({
  articleSlug: z.string().min(1).max(220),
  channel: z.enum(['WHATSAPP', 'INSTAGRAM', 'TELEGRAM', 'FACEBOOK', 'X', 'NATIVE', 'COPY_LINK', 'DOWNLOAD']),
  eventType: z.enum(['BUTTON_CLICK', 'PREVIEW', 'IMAGE_DOWNLOAD', 'NATIVE_SUCCESS', 'LINK_COPY']),
}).strict();

const shareCardRegistrationSchema = z.object({
  articleSlug: z.string().min(1).max(220),
  format: z.enum(['og', 'feed', 'story']),
  imageHash: z.string().regex(/^[a-f0-9]{64}$/),
  templateVersion: z.string().regex(/^ga-v[1-9]\d*$/),
}).strict();

const articleQuerySchema = paginationSchema.extend({
  category: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
});

const articleRelations = {
  category: { select: { slug: true, name: true } },
  heroMedia: { select: { publicUrl: true, altText: true, width: true, height: true } },
  sources: {
    orderBy: [{ isPrimary: 'desc' as const }, { addedAt: 'asc' as const }],
    include: { rawArticle: { include: { source: { select: { name: true, baseUrl: true } } } } },
  },
};

function publicArticle(article: {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  summary: string | null;
  content: string;
  publishedAt: Date | null;
  updatedAt: Date;
  seoTitle: string | null;
  seoDescription: string | null;
  seoKeywords: string[];
  category: { slug: string; name: string };
  heroMedia: { publicUrl: string | null; altText: string | null; width: number | null; height: number | null } | null;
  sources: Array<{
    isPrimary: boolean;
    attributionText: string | null;
    rawArticle: { sourceUrl: string; canonicalUrl: string | null; source: { name: string; baseUrl: string } };
  }>;
}) {
  return {
    id: article.id,
    slug: article.slug,
    title: article.title,
    subtitle: article.subtitle,
    summary: article.summary,
    content: article.content,
    publishedAt: article.publishedAt,
    updatedAt: article.updatedAt,
    seoTitle: article.seoTitle,
    seoDescription: article.seoDescription,
    seoKeywords: article.seoKeywords,
    category: article.category,
    heroImage: article.heroMedia?.publicUrl ? {
      url: article.heroMedia.publicUrl,
      alt: article.heroMedia.altText ?? article.title,
      width: article.heroMedia.width,
      height: article.heroMedia.height,
    } : null,
    sources: article.sources.map(({ isPrimary, attributionText, rawArticle }) => ({
      name: rawArticle.source.name,
      url: rawArticle.canonicalUrl ?? rawArticle.sourceUrl,
      publication: rawArticle.source.baseUrl,
      attributionText,
      isPrimary,
    })),
  };
}

export async function publicRoutes(app: FastifyInstance) {
  app.get('/media/articles/:filename', {
    config: { rateLimit: { max: 120, timeWindow: '1 minute' } },
    schema: { tags: ['Mídia'], summary: 'Entrega arte editorial original vinculada a uma matéria' },
  }, async (request, reply) => {
    const { filename } = parseInput(z.object({ filename: z.string().regex(/^[a-f0-9-]{36}\.png$/) }), request.params);
    const media = await prisma.mediaAsset.findFirst({ where: { storageKey: `media/articles/${filename}`, publicUrl: `/media/articles/${filename}`, licenseType: { not: 'UNKNOWN' } }, select: { id: true } });
    if (!media) throw new ApiError(404, 'NOT_FOUND', 'Imagem editorial não encontrada');
    let image: Buffer;
    try { image = await readFile(join(environment.ARTICLE_MEDIA_STORAGE_DIR, 'articles', filename)); }
    catch { throw new ApiError(404, 'NOT_FOUND', 'Imagem editorial não encontrada'); }
    return reply.type('image/png').header('Cache-Control', 'public, max-age=86400, immutable').header('X-Content-Type-Options', 'nosniff').send(image);
  });

  app.post('/share-cards/register', {
    config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
    schema: { tags: ['Compartilhamento'], summary: 'Registra card PNG já renderizado pelo portal' },
  }, async (request, reply) => {
    const input = parseInput(shareCardRegistrationSchema, request.body);
    const article = await prisma.article.findFirst({
      where: { slug: input.articleSlug, status: 'PUBLISHED', publishedAt: { not: null } },
      select: { id: true, slug: true },
    });
    if (!article) throw new ApiError(404, 'NOT_FOUND', 'Matéria publicada não encontrada');

    const format = input.format.toUpperCase() as 'OG' | 'FEED' | 'STORY';
    const imageUrl = new URL(`/noticia/${encodeURIComponent(article.slug)}/share/${input.format}`, environment.SITE_PUBLIC_URL).toString();
    const uniqueKey = { articleId_format_templateVersion: { articleId: article.id, format, templateVersion: input.templateVersion } };
    const previous = await prisma.shareCard.findUnique({ where: uniqueKey, select: { id: true, imageHash: true, imageUrl: true, updatedAt: true } });
    if (previous?.imageHash === input.imageHash && previous.imageUrl === imageUrl) {
      return { data: { id: previous.id, imageUrl: previous.imageUrl, imageHash: previous.imageHash, updatedAt: previous.updatedAt, created: false } };
    }

    const card = await prisma.shareCard.upsert({
      where: uniqueKey,
      update: { imageUrl, imageHash: input.imageHash },
      create: { articleId: article.id, format, imageUrl, imageHash: input.imageHash, templateVersion: input.templateVersion },
      select: { id: true, imageUrl: true, imageHash: true, updatedAt: true },
    });
    return reply.code(previous ? 200 : 201).send({ data: { ...card, created: !previous } });
  });

  app.post('/share-events', {
    schema: { tags: ['Público'], summary: 'Registra interação anônima de compartilhamento', body: { type: 'object', required: ['articleSlug', 'channel', 'eventType'], additionalProperties: false } },
  }, async (request, reply) => {
    const input = parseInput(shareEventSchema, request.body);
    const article = await prisma.article.findFirst({ where: { slug: input.articleSlug, status: 'PUBLISHED', publishedAt: { not: null } }, select: { id: true } });
    if (!article) throw new ApiError(404, 'NOT_FOUND', 'Matéria publicada não encontrada');
    await prisma.shareEvent.create({ data: { articleId: article.id, channel: input.channel, eventType: input.eventType, campaign: 'share_card', contentKey: input.articleSlug } });
    return reply.code(202).send({ data: { accepted: true } });
  });

  app.get('/categories', {
    schema: {
      tags: ['Público'],
      summary: 'Lista editorias ativas',
    },
  }, async () => {
    const data = await prisma.category.findMany({
      where: { isActive: true },
      select: { slug: true, name: true, description: true, sortOrder: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    return { data };
  });

  app.get('/articles', {
    schema: {
      tags: ['Público'],
      summary: 'Lista matérias publicadas',
      querystring: {
        type: 'object',
        properties: {
          category: { type: 'string' },
          cursor: { type: 'string', format: 'uuid' },
          limit: { type: 'integer', minimum: 1, maximum: 50, default: 20 },
        },
      },
    },
  }, async (request) => {
    const query = parseInput(articleQuerySchema, request.query);
    const category = query.category
      ? await prisma.category.findFirst({ where: { slug: query.category, isActive: true }, select: { id: true } })
      : null;
    if (query.category && !category) throw new ApiError(404, 'NOT_FOUND', 'Editoria não encontrada');

    if (query.cursor && !(await prisma.article.findUnique({ where: { id: query.cursor }, select: { id: true } }))) {
      throw new ApiError(400, 'INVALID_CURSOR', 'Cursor inválido');
    }

    const articles = await prisma.article.findMany({
      where: {
        status: 'PUBLISHED',
        publishedAt: { not: null },
        ...(category ? { OR: [{ categoryId: category.id }, { categoryLinks: { some: { categoryId: category.id } } }] } : {}),
      },
      include: articleRelations,
      orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });
    const hasMore = articles.length > query.limit;
    const page = hasMore ? articles.slice(0, query.limit) : articles;
    return {
      data: page.map(publicArticle),
      nextCursor: hasMore ? page.at(-1)?.id ?? null : null,
    };
  });

  app.get('/articles/:slug', {
    schema: {
      tags: ['Público'],
      summary: 'Consulta matéria publicada e suas fontes',
      params: { type: 'object', required: ['slug'], properties: { slug: { type: 'string' } } },
    },
  }, async (request) => {
    const params = parseInput(z.object({ slug: z.string().min(1).max(220) }), request.params);
    const article = await prisma.article.findFirst({
      where: { slug: params.slug, status: 'PUBLISHED', publishedAt: { not: null } },
      include: articleRelations,
    });
    if (!article) throw new ApiError(404, 'NOT_FOUND', 'Matéria não encontrada');
    return { data: publicArticle(article) };
  });

  app.get('/categories/:slug/articles', {
    schema: {
      tags: ['Público'],
      summary: 'Lista matérias publicadas de uma editoria',
      params: { type: 'object', required: ['slug'], properties: { slug: { type: 'string' } } },
      querystring: {
        type: 'object',
        properties: {
          cursor: { type: 'string', format: 'uuid' },
          limit: { type: 'integer', minimum: 1, maximum: 50, default: 20 },
        },
      },
    },
  }, async (request) => {
    const params = parseInput(z.object({ slug: z.string().min(1).max(120) }), request.params);
    const query = parseInput(paginationSchema, request.query);
    const category = await prisma.category.findFirst({ where: { slug: params.slug, isActive: true }, select: { id: true } });
    if (!category) throw new ApiError(404, 'NOT_FOUND', 'Editoria não encontrada');

    if (query.cursor && !(await prisma.article.findUnique({ where: { id: query.cursor }, select: { id: true } }))) {
      throw new ApiError(400, 'INVALID_CURSOR', 'Cursor inválido');
    }
    const articles = await prisma.article.findMany({
      where: { OR: [{ categoryId: category.id }, { categoryLinks: { some: { categoryId: category.id } } }], status: 'PUBLISHED', publishedAt: { not: null } },
      include: articleRelations,
      orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });
    const hasMore = articles.length > query.limit;
    const page = hasMore ? articles.slice(0, query.limit) : articles;
    return { data: page.map(publicArticle), nextCursor: hasMore ? page.at(-1)?.id ?? null : null };
  });
}
