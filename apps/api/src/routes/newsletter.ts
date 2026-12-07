import type { FastifyInstance } from 'fastify';
import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '@giro-alvinegro/database';
import { environment } from '../config.js';
import { ApiError } from '../lib/errors.js';
import { parseInput } from '../lib/validation.js';
import { z } from 'zod';
import { sendTransactionalEmail, unsubscribeToken } from '../services/email-provider.js';
import { authenticate, requirePermission } from '../plugins/auth.js';
import { createDailyNewsletterCampaign } from '../services/daily-newsletter.js';

const subscribeSchema = z.object({ email: z.string().trim().email().max(320), consent: z.literal(true) }).strict();
const tokenSchema = z.object({ token: z.string().min(40).max(100) }).strict();

function digest(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

export async function newsletterRoutes(app: FastifyInstance) {
  app.post('/newsletter/subscribe', {
    config: { rateLimit: { max: 5, timeWindow: '1 hour' } },
    schema: { tags: ['Newsletter'], summary: 'Registra consentimento e envia confirmação double opt-in' },
  }, async (request, reply) => {
    const input = parseInput(subscribeSchema, request.body);
    if (!environment.RESEND_API_KEY || !environment.NEWSLETTER_FROM_EMAIL) throw new ApiError(503, 'NEWSLETTER_NOT_CONFIGURED', 'A confirmação por e-mail ainda não está configurada.');
    const email = input.email.toLowerCase();
    const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });
    if (existing?.status === 'CONFIRMED') return reply.code(202).send({ data: { accepted: true } });

    const token = randomBytes(32).toString('base64url');
    const tokenHash = digest(token);
    const subscriber = existing
      ? await prisma.newsletterSubscriber.update({ where: { id: existing.id }, data: { status: 'PENDING', consentedAt: new Date(), consentSource: 'website_form', confirmedAt: null, unsubscribedAt: null, confirmationHash: tokenHash, unsubscribeHash: digest(unsubscribeToken(existing.id)) } })
      : await prisma.newsletterSubscriber.create({ data: { email, status: 'PENDING', consentedAt: new Date(), consentSource: 'website_form', confirmationHash: tokenHash } });
    if (!existing) await prisma.newsletterSubscriber.update({ where: { id: subscriber.id }, data: { unsubscribeHash: digest(unsubscribeToken(subscriber.id)) } });

    const confirmationUrl = new URL('/newsletter/confirmar', environment.SITE_PUBLIC_URL);
    confirmationUrl.searchParams.set('token', token);
    const html = `<main style="font-family:Arial,sans-serif;color:#171617"><p>Você pediu para receber o <strong>Giro Alvinegro — Resumo do Timão</strong>.</p><p>Confirme seu e-mail para concluir a inscrição:</p><p><a href="${escapeHtml(confirmationUrl.toString())}">Confirmar inscrição</a></p><p>Se você não solicitou, ignore esta mensagem. O cadastro não será ativado.</p></main>`;
    try {
      await sendTransactionalEmail(email, 'Confirme sua inscrição no Giro Alvinegro', html, `newsletter-confirm:${subscriber.id}:${tokenHash}`);
    } catch (error) {
      request.log.warn({ code: error instanceof ApiError ? error.code : 'EMAIL_PROVIDER_ERROR' }, 'Falha ao enviar confirmação da newsletter');
      throw error;
    }
    return reply.code(202).send({ data: { accepted: true } });
  });

  app.post('/newsletter/confirm', {
    schema: { tags: ['Newsletter'], summary: 'Confirma a inscrição por token one-time' },
  }, async (request) => {
    const { token } = parseInput(tokenSchema, request.body);
    const confirmationHash = digest(token);
    const subscriber = await prisma.newsletterSubscriber.findUnique({ where: { confirmationHash }, select: { id: true, status: true } });
    if (!subscriber || !['PENDING', 'CONFIRMED'].includes(subscriber.status)) throw new ApiError(410, 'NEWSLETTER_TOKEN_EXPIRED', 'Este link expirou ou a inscrição não está pendente.');
    if (subscriber.status === 'PENDING') {
      await prisma.newsletterSubscriber.updateMany({ where: { id: subscriber.id, status: 'PENDING' }, data: { status: 'CONFIRMED', confirmedAt: new Date() } });
    }
    return { data: { confirmed: true } };
  });

  app.post('/newsletter/unsubscribe', {
    schema: { tags: ['Newsletter'], summary: 'Cancela inscrição com token de descadastro' },
  }, async (request) => {
    const { token } = parseInput(tokenSchema, request.body);
    const result = await prisma.newsletterSubscriber.updateMany({ where: { unsubscribeHash: digest(token), status: { in: ['PENDING', 'CONFIRMED', 'BOUNCED'] } }, data: { status: 'UNSUBSCRIBED', unsubscribedAt: new Date() } });
    if (!result.count) throw new ApiError(410, 'NEWSLETTER_TOKEN_EXPIRED', 'Este link expirou ou a inscrição já foi cancelada.');
    return { data: { unsubscribed: true } };
  });
}

export async function adminNewsletterRoutes(app: FastifyInstance) {
  app.get('/admin/newsletter/summary', {
    preHandler: [authenticate, requirePermission('newsletter:manage')],
    schema: { tags: ['Newsletter'], summary: 'Consulta inscritos e últimas campanhas', security: [{ bearerAuth: [] }] },
  }, async () => {
    const [subscriberStatuses, campaigns] = await Promise.all([
      prisma.newsletterSubscriber.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.newsletterCampaign.findMany({ orderBy: { createdAt: 'desc' }, take: 20, select: { id: true, name: true, subject: true, status: true, scheduledAt: true, sentAt: true, createdAt: true, _count: { select: { deliveries: true } } } }),
    ]);
    const campaignDeliveries = campaigns.length
      ? await prisma.newsletterDelivery.groupBy({
        by: ['campaignId', 'status'],
        _count: { _all: true },
        where: { campaignId: { in: campaigns.map(({ id }) => id) } },
      })
      : [];
    return { data: { providerConfigured: Boolean(environment.RESEND_API_KEY && environment.NEWSLETTER_FROM_EMAIL), subscribers: Object.fromEntries(subscriberStatuses.map(({ status, _count }) => [status, _count._all])), campaigns: campaigns.map((campaign) => ({ ...campaign, deliveryStatus: Object.fromEntries(campaignDeliveries.filter((delivery) => delivery.campaignId === campaign.id).map(({ status, _count }) => [status, _count._all])) })) } };
  });

  app.post('/admin/newsletter/daily-run', {
    preHandler: [authenticate, requirePermission('newsletter:manage')],
    schema: { tags: ['Newsletter'], summary: 'Gera a edição diária a partir de matérias publicadas', security: [{ bearerAuth: [] }] },
  }, async () => {
    const result = await createDailyNewsletterCampaign();
    return { data: { id: result.campaign.id, name: result.campaign.name, status: result.campaign.status, scheduledAt: result.campaign.scheduledAt, ...(result.reused ? {} : { queued: result.queued }), reused: result.reused } };
  });
}
