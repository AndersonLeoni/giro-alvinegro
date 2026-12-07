import type { Metadata } from 'next';
import { EmptyEditorialState } from '../../components/empty-editorial-state';
import { SectionHeading } from '../../components/section-heading';
import { ArticleList } from '../../components/article-list';
import { getPublishedArticles } from '../../lib/articles';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Últimas notícias | Giro Alvinegro',
  description: 'Acompanhe as últimas notícias do Corinthians no Giro Alvinegro.',
  alternates: { canonical: '/noticias' },
};

export default async function LatestNewsPage() {
  const articles = await getPublishedArticles(50);
  return (
    <main className="inner-page" id="conteudo">
      <div className="site-container">
        <div className="page-intro">
          <p className="eyebrow"><span className="red-dot" /> ACOMPANHE O GIRO</p>
          <h1>Últimas <em>notícias.</em></h1>
          <p>Informação sobre o Corinthians, com as fontes e o contexto sempre por perto.</p>
        </div>
        <SectionHeading eyebrow="FEED EDITORIAL" title="O que está acontecendo" />
        {articles?.length ? <ArticleList articles={articles} /> : <EmptyEditorialState
          eyebrow={articles ? 'NENHUMA PUBLICAÇÃO NO AR' : 'CONEXÃO INDISPONÍVEL'}
          title={articles ? 'O feed ainda está vazio.' : 'Não foi possível carregar as notícias.'}
          description={articles ? 'As matérias publicadas pelo Giro aparecerão aqui com data, categoria e fontes.' : 'A página não conseguiu consultar o serviço de notícias. Tente novamente em instantes.'}
        />}
      </div>
    </main>
  );
}
