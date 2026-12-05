export type PublishedArticle = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  summary: string | null;
  content: string;
  publishedAt: string | null;
  category: { slug: string; name: string };
  heroImage: { url: string; alt: string; width: number | null; height: number | null } | null;
  sources: Array<{ name: string; url: string; attributionText: string | null; isPrimary: boolean }>;
};

const apiBaseUrl = () => (process.env.INTERNAL_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

export async function getPublishedArticles(limit = 20): Promise<PublishedArticle[] | null> {
  try {
    const response = await fetch(`${apiBaseUrl()}/api/v1/articles?limit=${limit}`);
    if (!response.ok) return null;
    const payload = (await response.json()) as { data?: PublishedArticle[] };
    return Array.isArray(payload.data) ? payload.data : null;
  } catch {
    return null;
  }
}

export async function getPublishedArticle(slug: string): Promise<PublishedArticle | null> {
  try {
    const response = await fetch(`${apiBaseUrl()}/api/v1/articles/${encodeURIComponent(slug)}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`API respondeu ${response.status}`);
    const payload = (await response.json()) as { data?: PublishedArticle };
    return payload.data ?? null;
  } catch {
    return null;
  }
}

export function formatPublishedDate(value: string | null): string {
  if (!value) return 'Publicado recentemente';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'America/Sao_Paulo' }).format(new Date(value));
}
