import { prisma } from '@giro-alvinegro/database';

export async function publishDueArticles(limit = 50): Promise<{ published: number; quarantined: number }> {
  const now = new Date();
  const due = await prisma.article.findMany({
    where: { status: 'SCHEDULED', scheduledAt: { lte: now } },
    select: { id: true },
    orderBy: [{ scheduledAt: 'asc' }, { id: 'asc' }],
    take: limit,
  });
  let published = 0;
  let quarantined = 0;

  for (const { id } of due) {
    const result = await prisma.$transaction(async (transaction) => {
      const article = await transaction.article.findUnique({
        where: { id },
        include: {
          evaluations: { orderBy: { createdAt: 'desc' }, take: 1 },
          sources: { include: { rawArticle: { select: { sourceId: true, status: true } } } },
          heroMedia: { select: { publicUrl: true, licenseType: true } },
          storyCluster: {
            include: {
              claims: {
                include: {
                  evidence: {
                    include: {
                      rawArticle: {
                        select: { sourceId: true, status: true, source: { select: { type: true } } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });
      if (!article || article.status !== 'SCHEDULED' || !article.scheduledAt || article.scheduledAt > now) return null;

      const evaluation = article.evaluations[0];
      const independentSourceCount = new Set(article.sources.filter(({ rawArticle }) => rawArticle.status !== 'DUPLICATE').map(({ rawArticle }) => rawArticle.sourceId)).size;
      const claims = article.storyCluster?.claims ?? [];
      const hasConflict = claims.some(({ classification }) => classification === 'CONFLICTING');
      const hasSupportedReviewedClaim = claims.some((claim) => {
        if (!['OFFICIAL', 'INDEPENDENTLY_CORROBORATED', 'ATTRIBUTED'].includes(claim.classification)) return false;
        const supportingEvidence = claim.evidence.filter(({ stance, rawArticle }) => stance === 'SUPPORTS' && rawArticle.status !== 'DUPLICATE');
        const supportingSources = new Set(supportingEvidence.map(({ rawArticle }) => rawArticle.sourceId));
        if (claim.classification === 'INDEPENDENTLY_CORROBORATED') return supportingSources.size >= 2;
        if (claim.classification === 'OFFICIAL') return supportingEvidence.some(({ rawArticle }) => rawArticle.source.type === 'OFFICIAL');
        return supportingSources.size >= 1;
      });
      const hasAuthorizedImage = Boolean(article.heroMedia?.publicUrl && article.heroMedia.licenseType !== 'UNKNOWN');
      const eligible = Boolean(evaluation && evaluation.decision === 'ELIGIBLE' && evaluation.totalScore >= 85 && independentSourceCount >= 2 && hasAuthorizedImage && !hasConflict && hasSupportedReviewedClaim);
      const nextStatus = eligible ? 'PUBLISHED' : 'QUARANTINED';
      const key = `scheduled-publication:${article.id}:${article.version}`;
      const changed = await transaction.article.updateMany({
        where: { id: article.id, version: article.version, status: 'SCHEDULED', scheduledAt: { lte: now } },
        data: { status: nextStatus, scheduledAt: null, ...(eligible ? { publishedAt: now } : {}), version: { increment: 1 } },
      });
      if (changed.count !== 1) return null;

      await transaction.auditLog.create({
        data: {
          action: eligible ? 'article.published.scheduled' : 'article.schedule.quarantined',
          targetType: 'article',
          targetId: article.id,
          idempotencyKey: key,
          metadata: {
            scheduledAt: article.scheduledAt.toISOString(),
            score: evaluation?.totalScore ?? null,
            sourceCount: independentSourceCount,
            hasAuthorizedImage,
            reason: eligible ? null : 'Critérios editoriais deixaram de ser atendidos antes da publicação.',
          },
        },
      });
      return eligible ? 'published' as const : 'quarantined' as const;
    });

    if (result === 'published') published += 1;
    if (result === 'quarantined') quarantined += 1;
  }
  return { published, quarantined };
}
