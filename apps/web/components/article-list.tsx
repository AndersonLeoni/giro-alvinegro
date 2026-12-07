import Link from 'next/link';
import Image from 'next/image';
import type { PublishedArticle } from '../lib/articles';
import { formatPublishedDate } from '../lib/articles';

export function ArticleList({ articles }: { articles: PublishedArticle[] }) {
  return (
    <div className="article-grid">
      {articles.map((article, index) => (
        <article className={`article-card${index === 0 ? ' article-card-featured' : ''}`} key={article.id}>
          <Link className="article-card-link" href={`/noticia/${article.slug}`}>
            <div className="article-card-image">
              <Image
                src={article.heroImage?.url ?? `/noticia/${encodeURIComponent(article.slug)}/opengraph-image`}
                alt={article.heroImage?.alt ?? `Arte editorial para ${article.title}`}
                fill
                sizes="(max-width: 600px) 100vw, (max-width: 900px) 50vw, 900px"
                unoptimized={Boolean(article.heroImage?.url && !article.heroImage.url.startsWith('/'))}
              />
              <span className="article-image-label">{article.category.name}</span>
            </div>
            <div className="article-card-meta">
              <span>{article.category.name}</span>
              <time dateTime={article.publishedAt ?? undefined}>{formatPublishedDate(article.publishedAt)}</time>
            </div>
            <h3>{article.title}</h3>
            <p>{article.summary ?? article.subtitle ?? article.content.slice(0, 180)}</p>
            <span className="article-card-bottom">Ler matéria <span aria-hidden="true">↗</span></span>
          </Link>
          <div className="article-card-sources">Fontes: {article.sources.map((source) => source.name).join(' · ')}</div>
        </article>
      ))}
    </div>
  );
}
