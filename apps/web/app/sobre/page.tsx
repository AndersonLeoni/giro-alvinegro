import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Sobre o Giro Alvinegro',
  description: 'Conheça o projeto editorial independente Giro Alvinegro.',
  alternates: { canonical: '/sobre' },
};

export default function AboutPage() {
  return (
    <main className="inner-page" id="conteudo">
      <div className="site-container">
        <div className="page-intro">
          <p className="eyebrow"><span className="red-dot" /> QUEM SOMOS</p>
          <h1>Um novo giro.<br /><em>A mesma paixão.</em></h1>
          <p>O Giro Alvinegro é um projeto editorial independente dedicado ao Sport Club Corinthians Paulista.</p>
        </div>
        <section className="about-panel">
          <p className="eyebrow">NOSSO COMPROMISSO</p>
          <h2>Informar com agilidade, origem clara e responsabilidade.</h2>
          <p>As reportagens do portal reúnem contexto próprio, imagens pertinentes e as fontes consultadas ao final. Rumores e declarações são atribuídos a quem os divulgou; informação não verificada não é apresentada como fato confirmado.</p>
          <p>As pautas passam por conferência editorial antes da publicação. Quando as evidências não sustentam uma matéria completa, o conteúdo permanece em revisão até que novas informações permitam avançar.</p>
          <p>Leia a <Link href="/politica-editorial">política editorial</Link> para conhecer os critérios de apuração, correção e uso de imagens.</p>
          <p>O Giro Alvinegro não é um canal oficial e não possui vínculo com o Sport Club Corinthians Paulista.</p>
        </section>
      </div>
    </main>
  );
}
