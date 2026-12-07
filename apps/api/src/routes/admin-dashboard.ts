import type { FastifyInstance } from 'fastify';
import { prisma } from '@giro-alvinegro/database';
import { authenticate, requirePermission } from '../plugins/auth.js';

export async function adminDashboardRoutes(app: FastifyInstance) {
  app.get('/admin/dashboard', {
    preHandler: [authenticate, requirePermission('articles:read')],
    schema: { tags: ['Administração · painel'], summary: 'Resumo operacional editorial e de audiência', security: [{ bearerAuth: [] }] },
  }, async () => {
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [articleStatuses, rawToday, rawProcessedToday, rawQuarantined, sourcesActive, failedFetches, workflowFailures, generationTotals, subscriberStatuses, shareEvents, workflows, popularGroups] = await Promise.all([
      prisma.article.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.rawArticle.count({ where: { fetchedAt: { gte: dayAgo } } }),
      prisma.rawArticle.count({ where: { fetchedAt: { gte: dayAgo }, status: { in: ['ASSIGNED', 'DUPLICATE', 'REJECTED', 'QUARANTINED'] } } }),
      prisma.rawArticle.count({ where: { fetchedAt: { gte: dayAgo }, status: 'QUARANTINED' } }),
      prisma.source.count({ where: { isActive: true } }),
      prisma.sourceFetch.count({ where: { status: 'FAILED', startedAt: { gte: dayAgo } } }),
      prisma.workflowExecution.count({ where: { status: 'FAILED', startedAt: { gte: dayAgo } } }),
      prisma.aiGeneration.aggregate({ _sum: { costUsd: true, promptTokens: true, completionTokens: true }, where: { createdAt: { gte: dayAgo } } }),
      prisma.newsletterSubscriber.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.shareEvent.groupBy({ by: ['channel', 'eventType'], _count: { _all: true }, where: { createdAt: { gte: weekAgo } } }),
      prisma.workflowExecution.findMany({ orderBy: { startedAt: 'desc' }, take: 8, select: { id: true, workflowKey: true, status: true, startedAt: true, finishedAt: true, errorCode: true, errorSummary: true } }),
      prisma.shareEvent.groupBy({ by: ['articleId'], _count: { _all: true }, where: { createdAt: { gte: weekAgo }, eventType: 'BUTTON_CLICK' }, orderBy: { _count: { articleId: 'desc' } }, take: 5 }),
    ]);
    const topArticles = popularGroups.length ? await prisma.article.findMany({ where: { id: { in: popularGroups.map(({ articleId }) => articleId) } }, select: { id: true, title: true, slug: true } }) : [];
    const countBy = (rows: Array<{ status: string; _count: { _all: number } }>, status: string) => rows.find((row) => row.status === status)?._count._all ?? 0;
    const published = countBy(articleStatuses, 'PUBLISHED');
    const quarantined = countBy(articleStatuses, 'QUARANTINED') + rawQuarantined;
    const confirmedSubscribers = countBy(subscriberStatuses, 'CONFIRMED');
    return {
      data: {
        period: { from: dayAgo.toISOString(), to: new Date().toISOString() },
        articles: { byStatus: Object.fromEntries(articleStatuses.map(({ status, _count }) => [status, _count._all])), published, quarantined },
        ingestion: { collectedLast24h: rawToday, processedLast24h: rawProcessedToday, activeSources: sourcesActive, failedFetchesLast24h: failedFetches },
        automation: { failedWorkflowsLast24h: workflowFailures, recentExecutions: workflows },
        ai: { costUsdLast24h: generationTotals._sum.costUsd?.toString() ?? null, tokensLast24h: (generationTotals._sum.promptTokens ?? 0) + (generationTotals._sum.completionTokens ?? 0) },
        newsletter: { confirmedSubscribers, byStatus: Object.fromEntries(subscriberStatuses.map(({ status, _count }) => [status, _count._all])), deliveryMetrics: null },
        shares: { eventsLast7d: shareEvents.reduce((sum, row) => sum + row._count._all, 0), byChannelAndEvent: shareEvents, topArticles: popularGroups.map((group) => ({ ...group, article: topArticles.find(({ id }) => id === group.articleId) ?? null })) },
        analytics: { visits: null, searchConsole: null },
      },
    };
  });
}
