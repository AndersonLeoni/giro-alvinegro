import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { formatPublishedDate, getPublishedArticle } from '../../../lib/articles';
import { ShareTools } from '../../../components/share-tools';

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const copinhaSlug = 'corinthians-cai-nos-penaltis-diante-do-fluminense-e-se-despede-da-copinha-feminina-ece7fcc0';
const copinhaArchivePhoto = 'https://centraldotimao.com.br/wp-content/uploads/2026/12/WhatsApp-Image-2026-11-28-at-16.12.54-1-1024x863.jpeg';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article) return { title: 'Matéria não encontrada | Giro Alvinegro' };
  const absoluteImage = new URL(`/noticia/${encodeURIComponent(article.slug)}/opengraph-image`, siteUrl).toString();
  return {
    title: article.seoTitle ?? `${article.title} | Giro Alvinegro`,
    description: article.seoDescription ?? article.summary ?? article.subtitle ?? 'Notícias do Corinthians com contexto e fontes consultadas.',
    keywords: article.seoKeywords,
    alternates: { canonical: `/noticia/${encodeURIComponent(article.slug)}` },
    openGraph: { type: 'article', title: article.title, description: article.summary ?? article.subtitle ?? undefined, publishedTime: article.publishedAt ?? undefined, images: [{ url: absoluteImage, width: 1200, height: 630, alt: `${article.title} · Giro Alvinegro` }] },
    twitter: { card: 'summary_large_image', title: article.title, images: [absoluteImage] },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article) notFound();

  const articleUrl = new URL(`/noticia/${encodeURIComponent(article.slug)}`, siteUrl).toString();
  const imageUrl = new URL(`/noticia/${encodeURIComponent(article.slug)}/opengraph-image`, siteUrl).toString();
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: article.title,
      description: article.summary ?? article.subtitle,
      datePublished: article.publishedAt,
      dateModified: article.updatedAt,
      mainEntityOfPage: articleUrl,
      image: [imageUrl],
      author: { '@type': 'Organization', name: 'Giro Alvinegro' },
      publisher: { '@type': 'Organization', name: 'Giro Alvinegro', url: siteUrl, logo: { '@type': 'ImageObject', url: `${siteUrl}/images/giro-alvinegro-cover.svg` } },
      articleSection: article.category.name,
      isAccessibleForFree: true,
      inLanguage: 'pt-BR',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: article.category.name, item: `${siteUrl}/categoria/${article.category.slug}` },
        { '@type': 'ListItem', position: 3, name: article.title, item: articleUrl },
      ],
    },
  ];

  return (
    <main className="inner-page" id="conteudo">
      <article className="site-container story-page">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replaceAll('<', '\\u003c') }} />
        <Link className="back-link" href="/noticias"><span aria-hidden="true">←</span> Últimas notícias</Link>
        <p className="eyebrow story-eyebrow"><span className="red-dot" /> {article.category.name} · GIRO ALVINEGRO</p>
        <h1>{article.title}</h1>
        {article.subtitle && <p className="story-subtitle">{article.subtitle}</p>}
        <div className="story-meta">Publicado em {formatPublishedDate(article.publishedAt)}</div>
        <figure className="story-hero">
          {slug === copinhaSlug ? <img src={copinhaArchivePhoto} alt="Jogadoras do Corinthians reunidas em roda durante atividade em campo" /> : <Image
              src={article.heroImage?.url ?? `/noticia/${encodeURIComponent(article.slug)}/opengraph-image`}
              alt={article.heroImage?.alt ?? `Arte editorial original para ${article.title}`}
              width={article.heroImage?.width ?? 1600}
              height={article.heroImage?.height ?? 840}
              priority
              sizes="(max-width: 900px) 100vw, 850px"
            />}
          {slug === copinhaSlug ? <figcaption>Imagem de arquivo da equipe feminina do Corinthians · Foto reproduzida pela <a href="https://centraldotimao.com.br/noticias/corinthians-empata-mas-e-eliminado-nos-penaltis-na-copinha-feminina/" target="_blank" rel="noreferrer">Central do Timão ↗</a></figcaption> : !article.heroImage ? <figcaption>Arte editorial original do Giro Alvinegro para esta reportagem.</figcaption> : article.heroImage.alt.startsWith('Ilustração') && <figcaption>Ilustração editorial do Giro Alvinegro</figcaption>}
        </figure>
        {article.summary && <aside className="story-standfirst" aria-label="Resumo da reportagem"><span>EM RESUMO</span><p>{article.summary}</p></aside>}
        {slug === copinhaSlug && <>
          <section className="match-scorecard" aria-label="Corinthians e Fluminense empataram em dois a dois; Fluminense venceu os pênaltis por sete a seis">
            <div className="score-team"><img src="https://commons.wikimedia.org/wiki/Special:Redirect/file/Official_Logo_of_Sport_Club_Corinthians_Paulista_crest_2026.png" alt="Escudo do Corinthians" /><span>CORINTHIANS</span></div>
            <strong className="score-result">2 <i>×</i> 2</strong>
            <div className="score-team"><img src="https://commons.wikimedia.org/wiki/Special:Redirect/file/Fluminense_Football_Club.svg" alt="Escudo do Fluminense" /><span>FLUMINENSE</span></div>
            <small>Fluminense venceu por 7 × 6 nos pênaltis · Copinha Feminina, quartas de final · CERET · 5 de dezembro de 2026</small>
          </section>
          <section className="match-report-card" aria-labelledby="copinha-report-heading">
            <div className="match-report-heading"><p className="eyebrow">SERVIÇO DO JOGO</p><h2 id="copinha-report-heading">Resumo da partida</h2></div>
            <div className="match-facts"><span><small>Competição</small><strong>Copinha Feminina · quartas de final</strong></span><span><small>Resultado</small><strong>2 × 2 · Fluminense 7 × 6 nos pênaltis</strong></span><span><small>Local</small><strong>CERET · São Paulo (SP)</strong></span><span><small>Data</small><strong>5 de dezembro de 2026</strong></span></div>
            <div className="match-goal-timeline"><h3>Gols</h3><p><b>40′ do 1º tempo</b><span>Kailane (contra) · Corinthians</span></p><p><b>Fim do 1º tempo</b><span>Bia Colares · Fluminense</span></p><p><b>11′ do 2º tempo</b><span>Carioca · Fluminense</span></p><p><b>32′ do 2º tempo</b><span>Dulce Maria · Corinthians</span></p></div>
            <p className="match-data-source">Placar e lances conferidos com <a href="https://www.gazetaesportiva.com/times/corinthians/corinthians-perde-para-o-fluminense-nos-penaltis-e-e-eliminado-da-copinha-feminina/" target="_blank" rel="noreferrer">Gazeta Esportiva</a> e <a href="https://centraldotimao.com.br/noticias/corinthians-empata-mas-e-eliminado-nos-penaltis-na-copinha-feminina/" target="_blank" rel="noreferrer">Central do Timão</a>.</p>
          </section>
        </>}
        {slug === 'corinthians-vence-remo-garante-vaga-sul-americana-2026' && <>
          <section className="match-scorecard" aria-label="Placar final: Remo zero, Corinthians três">
            <div className="score-team"><img src="https://commons.wikimedia.org/wiki/Special:Redirect/file/Escudo_oficial_do_Clube_do_Remo.png" alt="Escudo do Clube do Remo" /><span>REMO</span></div>
            <strong className="score-result">0 <i>×</i> 3</strong>
            <div className="score-team"><img src="https://commons.wikimedia.org/wiki/Special:Redirect/file/Official_Logo_of_Sport_Club_Corinthians_Paulista_crest_2026.png" alt="Escudo do Sport Club Corinthians Paulista" /><span>CORINTHIANS</span></div>
            <small>Mangueirão · Belém · 2 de dezembro de 2026</small>
          </section>
          <figure className="story-match-photo">
            <a href="https://ge.globo.com/futebol/times/corinthians/noticia/2026/12/02/atuacoes-do-corinthians-bidu-e-kaio-cesar-sao-os-melhores-em-vitoria-contra-o-remo-de-suas-notas.ghtml" target="_blank" rel="noreferrer">
              <img src="https://s2-ge.glbimg.com/jsLw-TVm-wR9N5eilwYYnC-BAiA=/1600x0/filters:format(jpeg)/https://i.s3.glbimg.com/v1/AUTH_bc8228b6673f488aa253bbcb03c80ec5/internal_photos/bs/2026/F/n/KC3vy0SpAAwvnJGZ5J1w/whatsapp-image-2026-12-02-at-21.32.12.jpeg" alt="Jogadores do Corinthians posam para foto antes da partida contra o Remo" loading="lazy" />
            </a>
            <figcaption>Jogadores do Corinthians antes da partida · Foto: Yago Rudá/ge · <a href="https://ge.globo.com/futebol/times/corinthians/noticia/2026/12/02/atuacoes-do-corinthians-bidu-e-kaio-cesar-sao-os-melhores-em-vitoria-contra-o-remo-de-suas-notas.ghtml" target="_blank" rel="noreferrer">ver matéria original no ge ↗</a></figcaption>
          </figure>
          <section className="story-video">
            <div><p className="eyebrow">LANCES DA PARTIDA</p><h2>Veja os melhores momentos</h2></div>
            <div className="story-video-frame"><iframe src="https://www.youtube.com/embed/zeBsru5T5_4?rel=0&playsinline=1" title="Melhores momentos de Remo 0 x 3 Corinthians, pelo ge TV" loading="eager" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /></div>
            <a href="https://www.youtube.com/watch?v=zeBsru5T5_4" target="_blank" rel="noreferrer">Vídeo: ge TV · assistir no YouTube ↗</a>
          </section>
          <section className="match-report-card" aria-labelledby="match-report-heading">
            <div className="match-report-heading"><p className="eyebrow">SERVIÇO DO JOGO</p><h2 id="match-report-heading">Resumo da partida</h2></div>
            <div className="match-facts"><span><small>Competição</small><strong>Brasileirão · 38ª rodada</strong></span><span><small>Data e horário</small><strong>2 de dezembro de 2026 · 21h30</strong></span><span><small>Estádio</small><strong>Mangueirão · Belém (PA)</strong></span><span><small>Árbitro</small><strong>Paulo Cesar Zanovelli da Silva</strong></span></div>
            <div className="match-goal-timeline"><h3>Gols do Corinthians</h3><p><b>22′ do 2º tempo</b><span>Matheus Bidu · assistência de Yuri Alberto</span></p><p><b>27′ do 2º tempo</b><span>Yuri Alberto · passe de Rodrigo Garro</span></p><p><b>45′ do 2º tempo</b><span>Kaio César · assistência de Vitinho</span></p></div>
            <div className="match-lineups"><div><h3>Remo</h3><p>Marcelo Rangel; Marcelinho, Zé Ivaldo, Marllon e Marlon; Zé Welison, Picco e Zé Ricardo; David Braga, Jajá e Gabriel Poveda. Técnico: Thiago Carpini.</p></div><div><h3>Corinthians</h3><p>Hugo Souza; Matheuzinho, André Ramalho, Gustavo Henrique e Hugo; Raniele, Breno Bidon e Rodrigo Garro; Kaio César, Matheus Bidu e Yuri Alberto. Técnico: Clarence Seedorf.</p></div></div>
            <p className="match-discipline"><strong>Cartões:</strong> amarelos para Marlon, Picco e Zé Ricardo (Remo). <strong>Vermelhos:</strong> nenhum.</p>
            <p className="match-data-source">Ficha e lances conferidos com a <a href="https://www.gazetaesportiva.com/campeonatos/brasileiro-serie-a/corinthians-vence-remo-garante-permanencia-na-serie-a-e-vai-a-sul-americana/" target="_blank" rel="noreferrer">Gazeta Esportiva</a>.</p>
          </section>
        </>}
        <div className="story-content">
          {article.content.split(/\n\s*\n/).filter(Boolean).map((block, index) => {
            const heading = block.match(/^##\s+(.+)$/);
            return heading ? <h2 key={index}>{heading[1]}</h2> : <p key={index}>{block.replace(/\*\*(.*?)\*\*/g, '$1')}</p>;
          })}
        </div>
        <ShareTools slug={article.slug} title={article.title} />
        <aside className="story-sources">
          <h2>Fontes consultadas</h2>
          <ul>{article.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.name} ↗</a></li>)}</ul>
          {slug === 'corinthians-vence-remo-garante-vaga-sul-americana-2026' && <p className="story-credits">Foto: Yago Rudá/ge. Escudos: <a href="https://commons.wikimedia.org/wiki/File:Escudo_oficial_do_Clube_do_Remo.png" target="_blank" rel="noreferrer">Clube do Remo</a> e <a href="https://commons.wikimedia.org/wiki/File:Official_Logo_of_Sport_Club_Corinthians_Paulista_crest_2026.png" target="_blank" rel="noreferrer">Corinthians (CC BY-SA 4.0)</a>. Melhores momentos: <a href="https://www.youtube.com/watch?v=zeBsru5T5_4" target="_blank" rel="noreferrer">ge TV</a>.</p>}
          {slug === copinhaSlug && <p className="story-credits">Foto de arquivo: <a href="https://centraldotimao.com.br/noticias/corinthians-empata-mas-e-eliminado-nos-penaltis-na-copinha-feminina/" target="_blank" rel="noreferrer">Central do Timão</a>. Escudos: Corinthians e <a href="https://commons.wikimedia.org/wiki/File:FFC_crest.svg" target="_blank" rel="noreferrer">Fluminense (Wikimedia Commons)</a>.</p>}
        </aside>
      </article>
    </main>
  );
}
