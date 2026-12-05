import type { Metadata } from 'next';
import { EmptyEditorialState } from '../../components/empty-editorial-state';
import { SectionHeading } from '../../components/section-heading';

export const metadata: Metadata = {
  title: 'Últimas notícias | Giro Alvinegro',
  description: 'Acompanhe as últimas notícias do Corinthians no Giro Alvinegro.',
};

export default function LatestNewsPage() {
  return (
    <main className="inner-page" id="conteudo">
      <div className="site-container">
        <div className="page-intro">
          <p className="eyebrow"><span className="red-dot" /> ACOMPANHE O GIRO</p>
          <h1>Últimas <em>notícias.</em></h1>
          <p>Informação sobre o Corinthians, com as fontes e o contexto sempre por perto.</p>
        </div>
        <SectionHeading eyebrow="FEED EDITORIAL" title="O que está acontecendo" />
        <EmptyEditorialState
          eyebrow="NENHUMA PUBLICAÇÃO NO AR"
          title="O feed ainda está vazio."
          description="Esta página vai reunir as matérias publicadas pelo Giro. Estamos preparando a estrutura editorial antes de abrir a cobertura."
        />
      </div>
    </main>
  );
}
