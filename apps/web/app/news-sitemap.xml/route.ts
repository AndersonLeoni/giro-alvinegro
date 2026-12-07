import { getAllPublishedArticles } from '../../lib/articles';

function xml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}

export async function GET() {
  const articles = await getAllPublishedArticles();
  if (!articles) return new Response('Sitemap de notícias temporariamente indisponível.', { status: 503 });

  const cutoff = Date.now() - 48 * 60 * 60 * 1000;
  const recent = articles.filter((article) => article.publishedAt && new Date(article.publishedAt).getTime() >= cutoff);
  const entries = recent.map((article) => `
  <url>
    <loc>${xml(new URL(`/noticia/${encodeURIComponent(article.slug)}`, process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').toString())}</loc>
    <news:news>
      <news:publication><news:name>Giro Alvinegro</news:name><news:language>pt-BR</news:language></news:publication>
      <news:publication_date>${xml(article.publishedAt as string)}</news:publication_date>
      <news:title>${xml(article.title)}</news:title>
    </news:news>
  </url>`).join('');

  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${entries}
</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300, stale-while-revalidate=600' } });
}
