import { ImageResponse } from 'next/og';
import { getPublishedArticle } from '../../../lib/articles';

export const alt = 'Giro Alvinegro · Notícias do Corinthians';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  const title = article?.title ?? 'Tudo sobre o Timão. Em um só lugar.';
  const category = article?.category.name ?? 'GIRO ALVINEGRO';

  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '58px 68px', color: '#f8f6f1', background: 'linear-gradient(135deg, #161616 0%, #252321 68%, #4a1216 100%)', fontFamily: 'Arial, sans-serif' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: '#e3212b', fontSize: 20, fontWeight: 800, letterSpacing: 3 }}>
        <div style={{ width: 12, height: 38, background: '#e3212b' }} /> GIRO ALVINEGRO
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 1030 }}>
        <div style={{ color: '#e3212b', fontSize: 19, fontWeight: 700, letterSpacing: 2 }}>{category.toLocaleUpperCase('pt-BR')}</div>
        <div style={{ display: 'flex', fontSize: title.length > 105 ? 45 : title.length > 70 ? 54 : 64, lineHeight: 1.12, fontWeight: 800, letterSpacing: -1.5 }}>{title}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #5c5852', paddingTop: 20, color: '#d4d0c9', fontSize: 19 }}>
        <span>Informação alvinegra, com contexto.</span><span>PORTAL INDEPENDENTE</span>
      </div>
    </div>,
    size,
  );
}
