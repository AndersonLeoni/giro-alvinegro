import type { MetadataRoute } from 'next';
import { getAllPublishedArticles } from '../lib/articles';
import { categories } from '../lib/categories';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
  const published = await getAllPublishedArticles();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteUrl, changeFrequency: 'daily', priority: 1 },
    { url: `${siteUrl}/noticias`, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${siteUrl}/sobre`, changeFrequency: 'monthly', priority: 0.3 },
    { url: `${siteUrl}/privacidade`, changeFrequency: 'yearly', priority: 0.2 },
    ...categories.map(({ slug }) => ({ url: `${siteUrl}/categoria/${slug}`, changeFrequency: 'daily' as const, priority: 0.7 })),
  ];

  return [
    ...staticRoutes,
    ...(published ?? []).map((article) => ({
      url: `${siteUrl}/noticia/${encodeURIComponent(article.slug)}`,
      lastModified: article.publishedAt ?? undefined,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ];
}
