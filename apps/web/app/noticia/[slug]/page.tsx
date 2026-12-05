import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Matéria | Giro Alvinegro',
  description: 'Matérias e informações sobre o Corinthians no Giro Alvinegro.',
};

export default function ArticlePage() {
  return (
    <main className="inner-page article-empty-page" id="conteudo">
      <div className="site-container article-empty-wrap">
        <p className="eyebrow"><span className="red-dot" /> GIRO ALVINEGRO · MATÉRIA</p>
        <div className="article-empty-mark" aria-hidden="true">GA<span>.</span></div>
        <h1>Essa matéria ainda não foi publicada.</h1>
        <p>Quando uma notícia estiver no ar, você encontrará aqui a matéria completa, a data de publicação e as fontes consultadas.</p>
        <Link className="button button-dark" href="/noticias">Voltar às últimas notícias <span aria-hidden="true">↗</span></Link>
      </div>
    </main>
  );
}
