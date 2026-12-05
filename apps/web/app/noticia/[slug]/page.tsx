import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { formatPublishedDate, getPublishedArticle } from '../../../lib/articles';

export const metadata: Metadata = {
  title: 'Matéria | Giro Alvinegro',
  description: 'Matérias e informações sobre o Corinthians no Giro Alvinegro.',
};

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
        <div className="story-content">
          {article.content.split(/\n\s*\n/).filter(Boolean).map((block, index) => {
            const heading = block.match(/^##\s+(.+)$/);
            return heading ? <h2 key={index}>{heading[1]}</h2> : <p key={index}>{block.replace(/\*\*(.*?)\*\*/g, '$1')}</p>;
          })}
        </div>
        <aside className="story-sources">
          <h2>Fontes consultadas</h2>
          <ul>{article.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.name} ↗</a></li>)}</ul>
        </aside>
      </article>
    </main>
  );
}
