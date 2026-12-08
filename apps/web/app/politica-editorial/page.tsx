import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Política editorial | Giro Alvinegro',
  description: 'Critérios de apuração, fontes, imagens, revisão e correções do Giro Alvinegro.',
  alternates: { canonical: '/politica-editorial' },
};

const editorialEmail = process.env.NEXT_PUBLIC_EDITORIAL_CONTACT_EMAIL?.trim();

export default function EditorialPolicyPage() {
  return (
    <main className="inner-page" id="conteudo">
      <article className="site-container privacy-page">
        <p className="eyebrow"><span className="red-dot" /> TRANSPARÊNCIA EDITORIAL</p>
        <h1>Como cobrimos o Timão.</h1>
        <p className="privacy-lead">O Giro Alvinegro é um projeto jornalístico independente e não possui vínculo oficial com o Sport Club Corinthians Paulista.</p>
        <section><h2>Apuração e fontes</h2><p>As reportagens identificam suas fontes ao final e acrescentam contexto próprio. Manchetes e semelhança entre relatos não bastam para confirmar uma informação. Rumores, declarações e dados ainda não corroborados são atribuídos com clareza; divergências permanecem explícitas.</p></section>
        <section><h2>Inteligência artificial e revisão</h2><p>Ferramentas de inteligência artificial podem auxiliar a organizar evidências e preparar rascunhos. O conteúdo gerado é revisado antes da publicação. Alegações sem sustentação, fontes insuficientes ou conflitos relevantes impedem que uma pauta avance como fato confirmado.</p></section>
        <section><h2>Imagens e direitos</h2><p>As matérias usam imagens próprias ou materiais com autorização/licença e crédito quando aplicável. Se uma foto autorizada não estiver disponível, usamos uma arte editorial original identificada como tal. A capa genérica do portal não substitui a imagem da reportagem.</p></section>
        <section><h2>Correções e atualizações</h2><p>Quando um erro é confirmado, a equipe corrige a matéria e registra a alteração no histórico editorial. Atualizações relevantes preservam a informação original quando isso for necessário para explicar a mudança.</p>
          {editorialEmail ? <p>Para apontar um erro ou pedir uma correção, escreva para <a href={`mailto:${editorialEmail}?subject=${encodeURIComponent('Correção editorial — Giro Alvinegro')}`}>{editorialEmail}</a>. Inclua o link da matéria e explique qual informação precisa ser verificada.</p> : <p>O canal público para pedidos de correção ainda será configurado antes do lançamento externo do portal.</p>}
        </section>
        <section><h2>Contato institucional</h2><p>O Giro Alvinegro é independente e não representa o Corinthians, seus atletas ou suas entidades esportivas.</p></section>
      </article>
    </main>
  );
}
