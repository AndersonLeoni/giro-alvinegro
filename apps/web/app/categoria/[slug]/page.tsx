import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { EmptyEditorialState } from '../../../components/empty-editorial-state';
import { SectionHeading } from '../../../components/section-heading';
import { ArticleList } from '../../../components/article-list';
import { getPublishedArticles } from '../../../lib/articles';
import { getCategory } from '../../../lib/categories';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) return { title: 'Editoria | Giro Alvinegro' };

  return {
    title: `${category.name} | Giro Alvinegro`,
    description: category.description,
    alternates: { canonical: `/categoria/${category.slug}` },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) notFound();
  const articles = await getPublishedArticles(50, slug);

  return (
    <main className="inner-page" id="conteudo">
      <div className="site-container">
        <div className="breadcrumbs"><Link href="/">Início</Link><span>/</span><span>Editorias</span><span>/</span><strong>{category.name}</strong></div>
        <div className="page-intro">
          <p className="eyebrow"><span className="red-dot" /> {category.eyebrow}</p>
          <h1>{category.name}<em>.</em></h1>
          <p>{category.description}</p>
        </div>
        <SectionHeading eyebrow="GIRO ALVINEGRO · EDITORIA" title="Matérias desta editoria" />
        {articles?.length ? <ArticleList articles={articles} /> : <EmptyEditorialState
          eyebrow={articles ? 'EDITORIA PRONTA · SEM PUBLICAÇÕES' : 'CONEXÃO INDISPONÍVEL'}
          title={articles ? 'Ainda não há matérias por aqui.' : 'Não foi possível carregar as notícias.'}
          description={articles ? 'Assim que houver conteúdo publicado nesta editoria, ele será listado nesta página com a atribuição das fontes.' : 'A página não conseguiu consultar o serviço de notícias. Tente novamente em instantes.'}
        />}
        <Link className="back-link" href="/#editorias"><span aria-hidden="true">←</span> Ver todas as editorias</Link>
      </div>
    </main>
  );
}
