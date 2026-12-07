import type { Metadata } from 'next';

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
          <p>O portal está em construção. Quando as matérias começarem a ser publicadas, cada uma deverá preservar a atribuição das fontes, distinguir fato de especulação e acrescentar contexto ao leitor.</p>
          <p>O Giro Alvinegro não é um canal oficial e não possui vínculo com o Sport Club Corinthians Paulista.</p>
        </section>
      </div>
    </main>
  );
}
