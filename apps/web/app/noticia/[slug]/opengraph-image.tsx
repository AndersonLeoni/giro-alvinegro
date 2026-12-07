import { ImageResponse } from 'next/og';
import { getPublishedArticle } from '../../../lib/articles';
import { getLocalShareImageDataUrl } from '../../../lib/share-image';

export const alt = 'Giro Alvinegro · Notícias do Corinthians';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  const title = article?.title ?? 'Tudo sobre o Timão. Em um só lugar.';
  const category = article?.category.name ?? 'GIRO ALVINEGRO';
  const heroImage = await getLocalShareImageDataUrl(article?.heroImage?.url);

  return new ImageResponse(
    <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '58px 68px', color: '#f8f6f1', background: 'linear-gradient(135deg, #161616 0%, #252321 68%, #4a1216 100%)', fontFamily: 'Arial, sans-serif' }}>
      {heroImage && <img src={heroImage} alt="" width="1200" height="630" style={{ position: 'absolute', right: 0, top: 0, width: '48%', height: '100%', objectFit: 'cover' }} />}
      {heroImage && <div style={{ position: 'absolute', left: 0, top: 0, width: '56%', height: '100%', background: '#171617' }} />}
      {!heroImage && <div style={{ position: 'absolute', right: 46, top: 116, width: 382, height: 290, border: '2px solid rgba(248,246,241,0.13)', borderRadius: 145, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ position: 'absolute', width: 142, height: 142, border: '2px solid rgba(248,246,241,0.13)', borderRadius: 71 }} />
        <div style={{ position: 'absolute', left: 190, top: 0, width: 2, height: 286, background: 'rgba(248,246,241,0.13)' }} />
        <div style={{ position: 'absolute', right: 0, top: 74, width: 80, height: 138, border: '2px solid rgba(248,246,241,0.13)' }} />
        <div style={{ position: 'absolute', right: 0, top: 105, width: 36, height: 76, border: '2px solid rgba(248,246,241,0.13)' }} />
        <div style={{ position: 'absolute', right: 82, bottom: 34, width: 126, height: 126, borderRadius: 63, background: 'linear-gradient(135deg, #f8f6f1, #a7a39c)', border: '8px solid #e3212b', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 18px 48px rgba(0,0,0,0.4)' }}>
          <div style={{ width: 42, height: 42, background: '#20201f', transform: 'rotate(45deg)' }} />
          <div style={{ position: 'absolute', left: 17, top: 21, width: 20, height: 20, borderRadius: 10, background: '#20201f' }} />
          <div style={{ position: 'absolute', right: 17, top: 21, width: 20, height: 20, borderRadius: 10, background: '#20201f' }} />
          <div style={{ position: 'absolute', left: 18, bottom: 20, width: 20, height: 20, borderRadius: 10, background: '#20201f' }} />
          <div style={{ position: 'absolute', right: 18, bottom: 20, width: 20, height: 20, borderRadius: 10, background: '#20201f' }} />
        </div>
      </div>}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 14, color: '#e3212b', fontSize: 20, fontWeight: 800, letterSpacing: 3 }}>
        <div style={{ width: 12, height: 38, background: '#e3212b' }} /> GIRO ALVINEGRO
      </div>
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 24, maxWidth: heroImage ? 590 : 760 }}>
        <div style={{ color: '#e3212b', fontSize: 19, fontWeight: 700, letterSpacing: 2 }}>{category.toLocaleUpperCase('pt-BR')}</div>
        <div style={{ display: 'flex', fontSize: heroImage ? (title.length > 105 ? 34 : title.length > 70 ? 44 : 54) : title.length > 105 ? 45 : title.length > 70 ? 54 : 64, lineHeight: 1.12, fontWeight: 800, letterSpacing: -1.5 }}>{title}</div>
      </div>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #5c5852', paddingTop: 20, color: '#d4d0c9', fontSize: 19 }}>
        <span>Informação alvinegra, com contexto.</span><span>PORTAL INDEPENDENTE</span>
      </div>
    </div>,
    size,
  );
}
