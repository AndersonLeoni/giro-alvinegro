export type PublishedArticle = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  summary: string | null;
  content: string;
  publishedAt: string | null;
  updatedAt: string;
  seoTitle: string | null;
  seoDescription: string | null;
  seoKeywords: string[];
  category: { slug: string; name: string };
  heroImage: { url: string; alt: string; width: number | null; height: number | null } | null;
  sources: Array<{ name: string; url: string; attributionText: string | null; isPrimary: boolean }>;
};

const apiBaseUrl = () => (process.env.INTERNAL_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

export async function getPublishedArticles(limit = 20, category?: string): Promise<PublishedArticle[] | null> {
  const query = new URLSearchParams({ limit: String(limit) });
  if (category) query.set('category', category);
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(`${apiBaseUrl()}/api/v1/articles?${query}`, {
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) {
        if (response.status >= 500 && attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 200 * (attempt + 1)));
          continue;
        }
        console.error(`[articles] API respondeu ${response.status} ao listar matérias.`);
        return null;
      }
      const payload = (await response.json()) as { data?: PublishedArticle[] };
      if (!Array.isArray(payload.data)) {
        console.error('[articles] API retornou formato inesperado ao listar matérias.');
        return null;
      }
      return payload.data;
    } catch (error) {
      lastError = error;
      if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 200 * (attempt + 1)));
    }
  }
  console.error('[articles] Falha ao consultar a API de matérias após 3 tentativas:', lastError);
  return null;
}

export async function getPublishedArticle(slug: string): Promise<PublishedArticle | null> {
  try {
    const response = await fetch(`${apiBaseUrl()}/api/v1/articles/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`API respondeu ${response.status}`);
    const payload = (await response.json()) as { data?: PublishedArticle };
    return payload.data ?? null;
  } catch (error) {
    console.error('[articles] Falha ao consultar matéria publicada:', error);
    return null;
  }
}

export async function getAllPublishedArticles(): Promise<PublishedArticle[] | null> {
  const articles: PublishedArticle[] = [];
  let cursor: string | null = null;

  for (let page = 0; page < 100; page += 1) {
    const query = new URLSearchParams({ limit: '50' });
    if (cursor) query.set('cursor', cursor);
    const response = await fetch(`${apiBaseUrl()}/api/v1/articles?${query}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    }).catch((error: unknown) => {
      console.error('[articles] Falha ao paginar matérias para o sitemap:', error);
      return null;
    });

    if (!response?.ok) {
      console.error(`[articles] Sitemap não pôde consultar a página do feed${response ? ` (${response.status})` : ''}.`);
      return null;
    }

    const payload = (await response.json()) as { data?: PublishedArticle[]; nextCursor?: string | null };
    if (!Array.isArray(payload.data)) return null;
    articles.push(...payload.data);
    cursor = payload.nextCursor ?? null;
    if (!cursor) return articles;
  }

  console.error('[articles] Paginação do sitemap excedeu o limite de 5000 matérias.');
  return articles;
}

export function formatPublishedDate(value: string | null): string {
  if (!value) return 'Publicado recentemente';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'America/Sao_Paulo' }).format(new Date(value));
}
