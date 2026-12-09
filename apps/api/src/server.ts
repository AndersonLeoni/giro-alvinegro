import Fastify, { type FastifyError } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import { randomUUID } from 'node:crypto';
import { prisma } from '@giro-alvinegro/database';
import { ApiError } from './lib/errors.js';
import { environment } from './config.js';
import { adminArticleRoutes } from './routes/admin-articles.js';
import { adminDashboardRoutes } from './routes/admin-dashboard.js';
import { adminNewsletterRoutes, newsletterRoutes } from './routes/newsletter.js';
import { adminIngestionRoutes } from './routes/admin-ingestion.js';
import { adminIntelligenceRoutes } from './routes/admin-intelligence.js';
import { adminSourceRoutes } from './routes/admin-sources.js';
import { authRoutes } from './routes/auth.js';
import { publicRoutes } from './routes/public.js';
import { pollDueRssSources } from './services/rss-ingestion.js';
import { processPendingRawArticles } from './services/intelligence-engine.js';
import { publishDueArticles } from './services/scheduled-publishing.js';
import { processNewsletterDeliveryBatch } from './services/daily-newsletter.js';
import { processAutomaticEditorialPipeline } from './services/automatic-editorial-pipeline.js';

const app = Fastify({
  bodyLimit: 1_048_576,
  genReqId: () => randomUUID(),
  logger: {
    redact: ['req.headers.authorization', 'req.headers.cookie', 'req.body.password', '*.password'],
  },
});

await app.register(helmet);
await app.register(cors, {
  origin: environment.corsOrigins,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  maxAge: 600,
});
await app.register(rateLimit, {
  max: 120,
  timeWindow: '1 minute',
  errorResponseBuilder: () => ({ error: { code: 'RATE_LIMITED', message: 'Limite de requisições excedido' } }),
});
await app.register(jwt, {
  secret: environment.JWT_SECRET,
  sign: { algorithm: 'HS256', expiresIn: '15m', iss: 'giro-alvinegro-api', aud: 'giro-alvinegro-admin' },
  verify: { algorithms: ['HS256'], allowedIss: 'giro-alvinegro-api', allowedAud: 'giro-alvinegro-admin' },
});
app.decorateRequest('adminIdentity', null);
await app.register(swagger, {
  openapi: {
    openapi: '3.1.0',
    info: {
      title: 'Giro Alvinegro API',
      version: '1.0.0',
      description: 'API versionada para consulta pública e operação editorial do Giro Alvinegro.',
    },
    servers: [{ url: `http://localhost:${environment.PORT}`, description: 'Desenvolvimento local' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        adminLoginBasic: { type: 'http', scheme: 'basic', description: 'Alternativa para clientes de automação; credencial guardada pelo cliente.' },
      },
    },
  },
});

app.get('/health/live', { schema: { hide: true } }, async () => ({ status: 'ok', service: 'giro-api' }));
app.get('/health/ready', { schema: { hide: true } }, async (_request, reply) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: 'ready', checks: { process: 'ok', database: 'ok' } };
  } catch {
    return reply.code(503).send({
      error: { code: 'DEPENDENCY_UNAVAILABLE', message: 'A API está ativa, mas o banco de dados não está disponível', requestId: reply.request.id },
    });
  }
});

await app.register(publicRoutes, { prefix: '/api/v1' });
await app.register(newsletterRoutes, { prefix: '/api/v1' });
await app.register(adminNewsletterRoutes, { prefix: '/api/v1' });
await app.register(authRoutes, { prefix: '/api/v1' });
await app.register(adminSourceRoutes, { prefix: '/api/v1' });
await app.register(adminIngestionRoutes, { prefix: '/api/v1' });
await app.register(adminIntelligenceRoutes, { prefix: '/api/v1' });
await app.register(adminArticleRoutes, { prefix: '/api/v1' });
await app.register(adminDashboardRoutes, { prefix: '/api/v1' });

let ingestionTimer: ReturnType<typeof setInterval> | undefined;
if (environment.INGESTION_SCHEDULER === 'api') {
  ingestionTimer = setInterval(() => {
    void (async () => {
      await pollDueRssSources();
      await processPendingRawArticles(50);
    })().catch((error: unknown) => app.log.warn({ errorName: error instanceof Error ? error.name : 'UnknownError' }, 'Falha ao executar ingestão e agrupamento'));
  }, 60_000);
  ingestionTimer.unref();
}

const automaticEditorialTimer = setInterval(() => {
  void processAutomaticEditorialPipeline(1).then((result) => {
    if (result.reviewed || result.generated || result.skipped) app.log.info(result, 'Pipeline editorial automático executado');
  }).catch((error: unknown) => app.log.warn({ errorName: error instanceof Error ? error.name : 'UnknownError' }, 'Falha ao verificar pautas para publicação automática'));
}, environment.EDITORIAL_PIPELINE_INTERVAL_MINUTES * 60_000);
automaticEditorialTimer.unref();

const scheduledPublishingTimer = setInterval(() => {
  void publishDueArticles().then((result) => {
    if (result.published || result.quarantined) app.log.info(result, 'Processamento de publicação agendada concluído');
  }).catch((error: unknown) => app.log.error({ errorName: error instanceof Error ? error.name : 'UnknownError' }, 'Falha ao processar publicações agendadas'));
}, 15_000);
scheduledPublishingTimer.unref();

if (environment.RESEND_API_KEY && environment.NEWSLETTER_FROM_EMAIL) {
  const newsletterTimer = setInterval(() => {
    void processNewsletterDeliveryBatch(10).then((result) => {
      if (result.processed || result.failed) app.log.info(result, 'Lote de newsletter processado');
    }).catch((error: unknown) => app.log.error({ errorName: error instanceof Error ? error.name : 'UnknownError' }, 'Falha ao processar newsletter'));
  }, 60_000);
  newsletterTimer.unref();
}

app.get('/api/docs/openapi.json', { schema: { hide: true } }, async () => app.swagger());

app.setNotFoundHandler((request, reply) => {
  return reply.code(404).send({
    error: { code: 'NOT_FOUND', message: 'Rota não encontrada', requestId: request.id },
  });
});

app.setErrorHandler((error: FastifyError, request, reply) => {
  if (error instanceof ApiError) {
    return reply.code(error.statusCode).send({
      error: {
        code: error.code,
        message: error.message,
        requestId: request.id,
        ...(error.details ? { details: error.details } : {}),
      },
    });
  }

  if (error.statusCode === 429) {
    return reply.code(429).send({ error: { code: 'RATE_LIMITED', message: 'Limite de requisições excedido', requestId: request.id } });
  }

  if (error.validation) {
    return reply.code(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Dados inválidos', requestId: request.id } });
  }

  if (error.statusCode === 400) {
    return reply.code(400).send({ error: { code: 'BAD_REQUEST', message: 'Requisição inválida', requestId: request.id } });
  }
  if (error.statusCode === 413) {
    return reply.code(413).send({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'O corpo da requisição excede o limite permitido', requestId: request.id } });
  }
  if (error.statusCode === 415) {
    return reply.code(415).send({ error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Tipo de conteúdo não suportado', requestId: request.id } });
  }

  if (error.code === 'P2002') {
    return reply.code(409).send({ error: { code: 'CONFLICT', message: 'Já existe um registro com esses dados', requestId: request.id } });
  }
  if (error.code === 'P2003') {
    return reply.code(409).send({ error: { code: 'RELATION_CONFLICT', message: 'A alteração conflita com registros relacionados', requestId: request.id } });
  }
  if (error.code === 'P2025') {
    return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Registro não encontrado', requestId: request.id } });
  }

  request.log.error({ requestId: request.id, errorName: error.name }, 'Falha não tratada na API');
  return reply.code(500).send({ error: { code: 'INTERNAL_ERROR', message: 'Não foi possível concluir a solicitação', requestId: request.id } });
});

app.addHook('onClose', async () => { if (ingestionTimer) clearInterval(ingestionTimer); clearInterval(automaticEditorialTimer); clearInterval(scheduledPublishingTimer); await prisma.$disconnect(); });

try {
  await app.listen({ host: environment.HOST, port: environment.PORT });
} catch (error) {
  app.log.error({ errorName: error instanceof Error ? error.name : 'UnknownError' }, 'Não foi possível iniciar a API');
  await app.close();
  process.exitCode = 1;
}
