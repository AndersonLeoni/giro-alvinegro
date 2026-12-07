import { createHash } from 'node:crypto';
import { prisma } from '@giro-alvinegro/database';
import { environment } from '../config.js';
import { ApiError } from '../lib/errors.js';
import { sendTransactionalEmail, unsubscribeToken } from './email-provider.js';

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function saoPauloDateKey(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const get = (key: string) => parts.find((part) => part.type === key)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export async function createDailyNewsletterCampaign() {
  if (!environment.RESEND_API_KEY || !environment.NEWSLETTER_FROM_EMAIL) throw new ApiError(503, 'NEWSLETTER_NOT_CONFIGURED', 'Configure RESEND_API_KEY e NEWSLETTER_FROM_EMAIL antes de ativar a edição diária.');

  const dateKey = saoPauloDateKey(new Date());
  const idempotencyKey = `giro-daily-newsletter:${dateKey}`;
  const previous = await prisma.newsletterCampaign.findUnique({ where: { idempotencyKey } });
  if (previous) return { campaign: previous, reused: true };

  const [articles, subscribers] = await Promise.all([
    prisma.article.findMany({ where: { status: 'PUBLISHED', publishedAt: { not: null } }, include: { category: { select: { name: true } } }, orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }], take: 5 }),
    prisma.newsletterSubscriber.findMany({ where: { status: 'CONFIRMED' }, select: { id: true, unsubscribeHash: true } }),
  ]);
  if (!articles.length) throw new ApiError(409, 'NEWSLETTER_WITHOUT_ARTICLES', 'Ainda não há matérias publicadas para compor a edição.');
  if (!subscribers.length) throw new ApiError(409, 'NEWSLETTER_WITHOUT_SUBSCRIBERS', 'Ainda não há inscrições confirmadas para receber a edição.');

  const siteUrl = environment.SITE_PUBLIC_URL.replace(/\/$/, '');
  const articleRows = articles.map((article) => {
    const url = new URL(`/noticia/${encodeURIComponent(article.slug)}`, siteUrl);
    url.searchParams.set('utm_source', 'newsletter');
    url.searchParams.set('utm_medium', 'email');
    url.searchParams.set('utm_campaign', 'giro_daily');
    url.searchParams.set('utm_content', `article_${article.slug}`);
    return `<li style="margin:0 0 24px"><p style="margin:0 0 7px;color:#b71f2b;font-size:12px;font-weight:bold;text-transform:uppercase">${escapeHtml(article.category.name)}</p><h2 style="margin:0 0 8px;font-size:20px"><a style="color:#171617;text-decoration:none" href="${escapeHtml(url.toString())}">${escapeHtml(article.title)}</a></h2>${article.summary ? `<p style="margin:0;color:#57524c;line-height:1.6">${escapeHtml(article.summary)}</p>` : ''}</li>`;
  }).join('');
  const content = `<div style="max-width:640px;margin:auto;font-family:Arial,sans-serif;color:#171617"><header style="padding:24px 0;border-bottom:3px solid #e3212b"><p style="margin:0;color:#b71f2b;font-size:12px;font-weight:bold;letter-spacing:3px">GIRO ALVINEGRO</p><h1 style="margin:10px 0 0;font-size:30px">Resumo do Timão</h1><p style="color:#77736e">${dateKey}</p></header><main style="padding:24px 0"><p>As matérias publicadas pelo Giro Alvinegro, com contexto e fontes ao final de cada reportagem.</p><ol style="padding-left:20px">${articleRows}</ol></main><footer style="padding:20px 0;border-top:1px solid #d8d4cd;color:#77736e;font-size:12px"><p>Giro Alvinegro · Portal independente</p><p><a href="{{unsubscribe_url}}">Cancelar inscrição</a></p></footer></div>`;
  const campaign = await prisma.newsletterCampaign.create({ data: { idempotencyKey, name: `GIRO ALVINEGRO — RESUMO DO TIMÃO · ${dateKey}`, subject: 'Giro Alvinegro — Resumo do Timão', status: 'SCHEDULED', content, scheduledAt: new Date() } });

  await prisma.newsletterDelivery.createMany({ data: subscribers.map(({ id }) => ({ subscriberId: id, campaignId: campaign.id, status: 'QUEUED' })), skipDuplicates: true });
  for (const subscriber of subscribers.filter((item) => !item.unsubscribeHash)) {
    await prisma.newsletterSubscriber.update({ where: { id: subscriber.id }, data: { unsubscribeHash: createHash(unsubscribeToken(subscriber.id)).digest('hex') } });
  }
  return { campaign, queued: subscribers.length, reused: false };
}

let dispatching = false;
export async function processNewsletterDeliveryBatch(limit = 10) {
  if (dispatching || !environment.RESEND_API_KEY || !environment.NEWSLETTER_FROM_EMAIL) return { processed: 0, failed: 0 };
  dispatching = true;
  let processed = 0;
  let failed = 0;
  try {
    const campaigns = await prisma.newsletterCampaign.findMany({ where: { status: { in: ['SCHEDULED', 'SENDING'] }, scheduledAt: { lte: new Date() } }, orderBy: { scheduledAt: 'asc' }, take: 3 });
    for (const campaign of campaigns) {
      if (campaign.status === 'SCHEDULED') await prisma.newsletterCampaign.update({ where: { id: campaign.id }, data: { status: 'SENDING' } });
      const deliveries = await prisma.newsletterDelivery.findMany({ where: { campaignId: campaign.id, status: { in: ['QUEUED', 'SENDING'] } }, include: { subscriber: true }, orderBy: { createdAt: 'asc' }, take: limit });
      for (const delivery of deliveries) {
        if (delivery.status === 'QUEUED') {
          const claimed = await prisma.newsletterDelivery.updateMany({ where: { id: delivery.id, status: 'QUEUED' }, data: { status: 'SENDING' } });
          if (claimed.count !== 1) continue;
        }
        if (delivery.subscriber.status !== 'CONFIRMED') {
          await prisma.newsletterDelivery.update({ where: { id: delivery.id }, data: { status: 'UNSUBSCRIBED' } });
          processed += 1;
          continue;
        }
        try {
          const token = unsubscribeToken(delivery.subscriberId);
          const unsubscribeUrl = new URL('/newsletter/descadastro', environment.SITE_PUBLIC_URL);
          unsubscribeUrl.searchParams.set('token', token);
          const html = (campaign.content ?? '').replaceAll('{{unsubscribe_url}}', escapeHtml(unsubscribeUrl.toString()));
          const sent = await sendTransactionalEmail(delivery.subscriber.email, campaign.subject, html, `newsletter-delivery:${delivery.id}`);
          await prisma.newsletterDelivery.update({ where: { id: delivery.id }, data: { status: 'SENT', providerId: sent.id ?? null, sentAt: new Date(), errorCode: null } });
          processed += 1;
        } catch (error) {
          await prisma.newsletterDelivery.update({ where: { id: delivery.id }, data: { status: 'FAILED', errorCode: error instanceof ApiError ? error.code : 'EMAIL_PROVIDER_ERROR' } });
          failed += 1;
        }
      }
      const [queued, sending, deliveryFailures] = await Promise.all([
        prisma.newsletterDelivery.count({ where: { campaignId: campaign.id, status: 'QUEUED' } }),
        prisma.newsletterDelivery.count({ where: { campaignId: campaign.id, status: 'SENDING' } }),
        prisma.newsletterDelivery.count({ where: { campaignId: campaign.id, status: 'FAILED' } }),
      ]);
      if (!queued && !sending) await prisma.newsletterCampaign.update({ where: { id: campaign.id }, data: { status: deliveryFailures ? 'FAILED' : 'SENT', sentAt: deliveryFailures ? null : new Date() } });
    }
    return { processed, failed };
  } finally {
    dispatching = false;
  }
}
