import Link from 'next/link';
import type { PublishedArticle } from '../lib/articles';
import { formatPublishedDate } from '../lib/articles';

export function ArticleList({ articles }: { articles: PublishedArticle[] }) {
  return (
    <div className="article-grid">
      {articles.map((article, index) => (
        <article className={`article-card${index === 0 ? ' article-card-featured' : ''}`} key={article.id}>
          <Link className="article-card-link" href={`/noticia/${article.slug}`}>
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
