import Link from 'next/link';
import { EmptyEditorialState } from '../components/empty-editorial-state';
import { SectionHeading } from '../components/section-heading';
import { categories } from '../lib/categories';
import { getPublishedArticles } from '../lib/articles';
import { ArticleList } from '../components/article-list';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const articles = await getPublishedArticles(3);
  return (
    <main id="conteudo">
      <section className="home-hero">
        <div className="site-container hero-grid">
          <div className="hero-copy">
            <p className="hero-kicker"><span /> PORTAL INDEPENDENTE DO CORINTHIANS</p>
            <h1>Tudo sobre o Timão.<br /><em>Com contexto.</em></h1>
            <p className="hero-description">
              Uma nova casa para acompanhar o Corinthians com informação, origem clara e respeito por quem torce.
            </p>
            <div className="hero-actions">
              <Link className="button button-light" href="/noticias">
                Ver últimas notícias <span aria-hidden="true">↗</span>
              </Link>
              <a className="text-link text-link-light" href="#editorias">Conhecer editorias <span aria-hidden="true">↓</span></a>
            </div>
            <div className="hero-note"><span className="note-line" /> Informação responsável. Independência editorial.</div>
          </div>

          <div className="hero-art" aria-label="Arte tipográfica da marca Giro Alvinegro">
            <div className="art-orbit orbit-one" />
            <div className="art-orbit orbit-two" />
            <div className="art-crosshair crosshair-top" />
            <div className="art-crosshair crosshair-bottom" />
            <div className="art-ring"><span>G</span></div>
            <p className="art-label art-label-top">GIRO<br />ALVINEGRO</p>
            <p className="art-label art-label-bottom">FIEL AO FATO<br /><span>DESDE O PRIMEIRO GIRO</span></p>
            <span className="art-number">01</span>
          </div>
        </div>
        <div className="hero-ticker" aria-hidden="true">
          <div className="site-container ticker-inner">
            <span>NOTÍCIA COM ORIGEM</span><i />
            <span>COBERTURA INDEPENDENTE</span><i />
            <span>PAIXÃO COM RESPONSABILIDADE</span><i />
            <span>NOTÍCIA COM ORIGEM</span>
          </div>
        </div>
      </section>

      <section className="latest-section page-section">
        <div className="site-container">
          <SectionHeading
            eyebrow="O GIRO COMEÇA AQUI"
            title="Últimas do Timão"
            action={<Link className="text-link" href="/noticias">Ir para notícias <span aria-hidden="true">↗</span></Link>}
          />
          {articles?.length ? <ArticleList articles={articles} /> : <EmptyEditorialState
            eyebrow={articles ? 'REDAÇÃO EM PREPARAÇÃO' : 'CONEXÃO INDISPONÍVEL'}
            title={articles ? 'Nenhuma notícia publicada ainda.' : 'Não foi possível carregar as notícias.'}
            description={articles ? 'Quando uma matéria entrar no ar, ela aparece aqui com data, categoria e suas fontes.' : 'A página não conseguiu consultar o serviço de notícias. Tente novamente em instantes.'}
          />}
        </div>
      </section>

      <section className="editorial-promise">
        <div className="site-container promise-grid">
          <div className="promise-stamp" aria-hidden="true"><span>GA</span><i>·</i><span>01</span></div>
          <div className="promise-copy">
            <p className="eyebrow eyebrow-red">O JEITO GIRO DE INFORMAR</p>
            <h2>Paixão na arquibancada.<br /><span>Responsabilidade na notícia.</span></h2>
          </div>
          <p className="promise-description">Cada informação precisa ter origem. Cada história merece contexto. Esse é o compromisso que guia o portal.</p>
        </div>
      </section>

      <section className="categories-section page-section" id="editorias">
        <div className="site-container">
          <SectionHeading eyebrow="NAVEGUE PELO UNIVERSO ALVINEGRO" title="Cada assunto, no seu lugar." />
          <div className="category-grid">
            {categories.map((category, index) => (
              <Link className="category-card" href={`/categoria/${category.slug}`} key={category.slug}>
                <span className="category-card-top"><span>{category.eyebrow}</span><span className="category-arrow" aria-hidden="true">↗</span></span>
                <span className="category-symbol" aria-hidden="true">{category.symbol}</span>
                <span className="category-card-bottom">
                  <span><strong>{category.name}</strong><small>{category.description}</small></span>
                  <span className="category-index">0{index + 1}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="home-bottom page-section">
        <div className="site-container home-bottom-grid">
          <div>
            <p className="eyebrow">UM PORTAL FEITO PARA A FIEL</p>
            <h2>O Corinthians é gigante.<br /><span>A cobertura também pode ser.</span></h2>
          </div>
          <p>O Giro Alvinegro é independente e está sendo construído para reunir informação confiável sobre o Timão — sem confusão com os canais oficiais do clube.</p>
        </div>
      </section>
    </main>
  );
}
