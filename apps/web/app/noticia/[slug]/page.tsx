import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { formatPublishedDate, getPublishedArticle } from '../../../lib/articles';

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article) return { title: 'Matéria não encontrada | Giro Alvinegro' };
  const imageUrl = article.heroImage?.url ?? '/images/giro-alvinegro-cover.svg';
  const absoluteImage = new URL(imageUrl, siteUrl).toString();
  return {
    title: `${article.title} | Giro Alvinegro`,
    description: article.summary ?? article.subtitle ?? 'Notícias do Corinthians com contexto e fontes consultadas.',
    openGraph: { type: 'article', title: article.title, description: article.summary ?? article.subtitle ?? undefined, publishedTime: article.publishedAt ?? undefined, images: [{ url: absoluteImage, width: article.heroImage?.width ?? 1600, height: article.heroImage?.height ?? 900, alt: article.heroImage?.alt ?? article.title }] },
    twitter: { card: 'summary_large_image', title: article.title, images: [absoluteImage] },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article) notFound();

  return (
    <main className="inner-page" id="conteudo">
      <article className="site-container story-page">
        <Link className="back-link" href="/noticias"><span aria-hidden="true">←</span> Últimas notícias</Link>
        <p className="eyebrow story-eyebrow"><span className="red-dot" /> {article.category.name} · GIRO ALVINEGRO</p>
        <h1>{article.title}</h1>
        {article.subtitle && <p className="story-subtitle">{article.subtitle}</p>}
        <div className="story-meta">Publicado em {formatPublishedDate(article.publishedAt)}</div>
        <figure className="story-hero">
          <Image
            src={article.heroImage?.url ?? '/images/giro-alvinegro-cover.svg'}
            alt={article.heroImage?.alt ?? 'Ilustração editorial do Giro Alvinegro'}
            width={article.heroImage?.width ?? 1600}
            height={article.heroImage?.height ?? 900}
            priority
            sizes="(max-width: 900px) 100vw, 850px"
          />
          {article.heroImage?.alt.startsWith('Ilustração') && <figcaption>Ilustração editorial do Giro Alvinegro</figcaption>}
        </figure>
        {slug === 'corinthians-vence-remo-garante-vaga-sul-americana-2026' && <>
          <section className="match-scorecard" aria-label="Placar final: Remo zero, Corinthians três">
            <div className="score-team"><img src="https://commons.wikimedia.org/wiki/Special:Redirect/file/Escudo_oficial_do_Clube_do_Remo.png" alt="Escudo do Clube do Remo" /><span>REMO</span></div>
            <strong className="score-result">0 <i>×</i> 3</strong>
            <div className="score-team"><img src="https://commons.wikimedia.org/wiki/Special:Redirect/file/Official_Logo_of_Sport_Club_Corinthians_Paulista_crest_2026.png" alt="Escudo do Sport Club Corinthians Paulista" /><span>CORINTHIANS</span></div>
            <small>Mangueirão · Belém · 2 de dezembro de 2026</small>
          </section>
          <p className="story-photo-credit">Foto da partida: Rodrigo Gazzanel/Agência Corinthians · <a href="https://www.gazetaesportiva.com/campeonatos/brasileiro-serie-a/corinthians-vence-remo-garante-permanencia-na-serie-a-e-vai-a-sul-americana/" target="_blank" rel="noreferrer">ver publicação original na Gazeta Esportiva ↗</a></p>
          <section className="story-video">
            <div><p className="eyebrow">LANCES DA PARTIDA</p><h2>Veja os melhores momentos</h2></div>
            <div className="story-video-frame"><iframe src="https://www.youtube-nocookie.com/embed/zeBsru5T5_4?rel=0" title="Melhores momentos de Remo 0 x 3 Corinthians, pelo ge TV" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /></div>
            <a href="https://www.youtube.com/watch?v=zeBsru5T5_4" target="_blank" rel="noreferrer">Vídeo: ge TV · assistir no YouTube ↗</a>
          </section>
        </>}
        <div className="story-content">
          {article.content.split(/\n\s*\n/).filter(Boolean).map((block, index) => {
            const heading = block.match(/^##\s+(.+)$/);
            return heading ? <h2 key={index}>{heading[1]}</h2> : <p key={index}>{block.replace(/\*\*(.*?)\*\*/g, '$1')}</p>;
          })}
        </div>
        <aside className="story-sources">
          <h2>Fontes consultadas</h2>
          <ul>{article.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.name} ↗</a></li>)}</ul>
          {slug === 'corinthians-vence-remo-garante-vaga-sul-americana-2026' && <p className="story-credits">Foto: Rodrigo Gazzanel/Agência Corinthians, publicada pela <a href="https://www.gazetaesportiva.com/campeonatos/brasileiro-serie-a/corinthians-vence-remo-garante-permanencia-na-serie-a-e-vai-a-sul-americana/" target="_blank" rel="noreferrer">Gazeta Esportiva</a>. Escudos: <a href="https://commons.wikimedia.org/wiki/File:Escudo_oficial_do_Clube_do_Remo.png" target="_blank" rel="noreferrer">Clube do Remo</a> e <a href="https://commons.wikimedia.org/wiki/File:Official_Logo_of_Sport_Club_Corinthians_Paulista_crest_2026.png" target="_blank" rel="noreferrer">Corinthians (CC BY-SA 4.0)</a>. Melhores momentos: <a href="https://www.youtube.com/watch?v=zeBsru5T5_4" target="_blank" rel="noreferrer">ge TV</a>.</p>}
        </aside>
      </article>
    </main>
  );
}
