import 'dotenv/config';
import { createHash } from 'node:crypto';
import { prisma } from '@giro-alvinegro/database';
import { classifyArticleCategories } from '../src/services/article-categories.js';

const articles = await prisma.article.findMany({
  include: {
    categoryLinks: { select: { categoryId: true, isPrimary: true } },
    sources: { include: { rawArticle: { select: { title: true } } } },
  },
});
const categories = await prisma.category.findMany({ where: { isActive: true }, select: { id: true, slug: true } });
const categoryBySlug = new Map(categories.map((category) => [category.slug, category.id]));
let updated = 0;

for (const article of articles) {
  const sourceTitles = article.sources.map(({ rawArticle }) => rawArticle.title);
  const slugs = classifyArticleCategories(article.title, article.summary, ...sourceTitles);
  const targetIds = slugs.map((slug) => categoryBySlug.get(slug)).filter((id): id is string => Boolean(id));
  const primaryCategoryId = categoryBySlug.get(slugs[0]);
  if (!primaryCategoryId || targetIds.length !== slugs.length) continue;
  const changed = article.categoryId !== primaryCategoryId || article.categoryLinks.length !== targetIds.length || targetIds.some((id) => !article.categoryLinks.some((link) => link.categoryId === id && link.isPrimary === (id === primaryCategoryId)));
  if (!changed) continue;

  await prisma.$transaction(async (transaction) => {
    if (article.categoryId !== primaryCategoryId) {
      await transaction.article.update({ where: { id: article.id }, data: { categoryId: primaryCategoryId, version: { increment: 1 } } });
      const latestVersion = await transaction.articleVersion.aggregate({ where: { articleId: article.id }, _max: { version: true } });
      await transaction.articleVersion.create({
        data: {
          articleId: article.id,
          version: (latestVersion._max.version ?? 0) + 1,
          title: article.title,
          subtitle: article.subtitle,
          summary: article.summary,
          content: article.content,
          changeReason: `Reindexação editorial: editoria principal ${slugs[0]}.`,
        },
      });
    }
    await transaction.articleCategory.deleteMany({ where: { articleId: article.id, categoryId: { notIn: targetIds } } });
    for (const categoryId of targetIds) {
      await transaction.articleCategory.upsert({
        where: { articleId_categoryId: { articleId: article.id, categoryId } },
        update: { isPrimary: categoryId === primaryCategoryId },
        create: { articleId: article.id, categoryId, isPrimary: categoryId === primaryCategoryId },
      });
    }
    const hash = createHash('sha256').update([...slugs].sort().join('|')).digest('hex').slice(0, 20);
    await transaction.auditLog.upsert({
      where: { idempotencyKey: `category-index:${article.id}:${hash}` },
      update: {},
      create: {
        action: 'article.categories.reindexed',
        targetType: 'article',
        targetId: article.id,
        idempotencyKey: `category-index:${article.id}:${hash}`,
        metadata: { categories: slugs.join(','), primaryCategory: slugs[0] },
      },
    });
  });
  updated += 1;
}

process.stdout.write(`Reindexação concluída: ${updated} matérias atualizadas.\n`);
await prisma.$disconnect();
