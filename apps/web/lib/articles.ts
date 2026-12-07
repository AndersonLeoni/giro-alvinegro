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
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(`${apiBaseUrl()}/api/v1/articles?limit=${limit}`, {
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
