import { ImageResponse } from 'next/og';
import { getPublishedArticle } from '../../../../../lib/articles';
import { getLocalShareImageDataUrl } from '../../../../../lib/share-image';
import { getOrCreateStoredShareCard, type ShareCardFormat } from '../../../../../lib/share-card-storage';

export const dynamic = 'force-dynamic';

const sizes = {
  og: { width: 1200, height: 630 },
  feed: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
} as const;
const templateVersion = 'ga-v3';
const apiBaseUrl = (process.env.INTERNAL_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string; format: string }> }) {
  const { slug, format } = await params;
  if (!Object.hasOwn(sizes, format)) return new Response('Formato de card inválido.', { status: 404 });
  const article = await getPublishedArticle(slug);
  if (!article) return new Response('Matéria não encontrada.', { status: 404 });

  const { width, height } = sizes[format as keyof typeof sizes];
  const card = await getOrCreateStoredShareCard({ slug: article.slug, format: format as ShareCardFormat, templateVersion }, async () => {
    const heroImage = await getLocalShareImageDataUrl(article.heroImage?.url);
    const compact = height < 800;
    const titleSize = article.title.length > 115 ? (compact ? 32 : heroImage ? 40 : 52) : article.title.length > 72 ? (compact ? 39 : heroImage ? 48 : 62) : compact ? 48 : heroImage ? 62 : 76;
    const heroHeight = height > 1500 ? '46%' : '44%';
    const contentPlacement = heroImage && !compact ? {
      position: 'absolute' as const,
      top: height > 1500 ? '49%' : '47%',
      left: 82,
      right: 82,
    } : {};
    const response = new ImageResponse(
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', overflow: 'hidden', padding: compact ? '54px 64px' : '82px 82px', color: '#f8f6f1', background: 'linear-gradient(145deg, #171617 0%, #262223 60%, #45131a 100%)', fontFamily: 'Arial, sans-serif' }}>
        {heroImage && <img src={heroImage} alt="" width={width} height={Math.round(width * 0.6)} style={{ position: 'absolute', right: 0, top: 0, width: compact ? '48%' : '100%', height: compact ? '100%' : heroHeight, objectFit: 'cover' }} />}
        {heroImage && compact && <div style={{ position: 'absolute', left: 0, top: 0, width: '57%', height: '100%', background: '#171617' }} />}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 18, color: '#e3212b', fontSize: compact ? 22 : 28, fontWeight: 800, letterSpacing: 5 }}><div style={{ width: 14, height: 44, background: '#e3212b' }} />GIRO ALVINEGRO</div>
        {!heroImage && <div style={{ position: 'absolute', right: compact ? 34 : 70, top: compact ? 126 : 250, width: compact ? 330 : 520, height: compact ? 330 : 520, border: '2px solid rgba(248,246,241,0.12)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: '72%', height: '72%', border: '2px dashed rgba(248,246,241,0.18)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div style={{ width: '52%', height: '52%', borderRadius: '50%', border: '14px solid #e3212b', background: 'radial-gradient(circle at 35% 35%, #f8f6f1, #b5b0a8 68%, #393535 70%)' }} /></div>
        </div>}
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: compact ? 24 : 30, maxWidth: compact ? (heroImage ? 520 : 930) : 860, ...contentPlacement }}>
          <div style={{ color: '#e3212b', fontSize: compact ? 19 : 25, fontWeight: 800, letterSpacing: 3 }}>{article.category.name.toLocaleUpperCase('pt-BR')}</div>
          <div style={{ display: 'flex', fontSize: titleSize, lineHeight: 1.12, fontWeight: 800, letterSpacing: -1.8, textShadow: '0 5px 24px rgba(0,0,0,0.2)' }}>{article.title}</div>
          {!compact && article.subtitle && <div style={{ display: 'flex', maxWidth: 800, color: '#d0cbc4', fontSize: 31, lineHeight: 1.4 }}>{article.subtitle}</div>}
        </div>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #5c5852', paddingTop: 24, color: '#d4d0c9', fontSize: compact ? 18 : 25 }}><span>Informação alvinegra, com contexto.</span><span>LEIA A MATÉRIA ↗</span></div>
      </div>,
      { width, height },
    );
    return Buffer.from(await response.arrayBuffer());
  });

  const registration = await fetch(`${apiBaseUrl}/api/v1/share-cards/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ articleSlug: article.slug, format, imageHash: card.imageHash, templateVersion }),
    cache: 'no-store',
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);
  if (!registration?.ok) console.error('[share-card] Não foi possível registrar os metadados do card no banco.');

  return new Response(new Uint8Array(card.image), {
    headers: {
      'Content-Type': 'image/png',
      'Content-Length': String(card.image.byteLength),
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      ETag: `"${card.imageHash}"`,
    },
  });
}
