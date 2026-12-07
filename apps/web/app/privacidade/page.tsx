import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacidade | Giro Alvinegro',
  description: 'Como o Giro Alvinegro trata dados de inscrição da newsletter.',
  alternates: { canonical: '/privacidade' },
};

export default function PrivacyPage() {
  return <main className="inner-page" id="conteudo"><article className="site-container privacy-page"><p className="eyebrow"><span className="red-dot" /> TRANSPARÊNCIA</p><h1>Privacidade e newsletter.</h1><p className="privacy-lead">Esta página descreve o tratamento de dados do cadastro do Giro Alvinegro — Resumo do Timão.</p>
    <section><h2>Dados e finalidade</h2><p>O formulário solicita apenas o endereço de e-mail e o consentimento para receber a newsletter. O cadastro fica pendente até que a pessoa confirme o link enviado ao e-mail. O endereço é usado para enviar as edições e registrar o estado da inscrição.</p></section>
    <section><h2>Envio e confirmação</h2><p>Quando o serviço estiver configurado, a confirmação e as edições são enviadas pelo provedor transacional Resend, por meio de sua API. O endereço é transmitido ao provedor para a entrega. O Giro não envia campanhas a cadastros pendentes nem registra quem compartilha uma notícia.</p></section>
    <section><h2>Cancelamento</h2><p>Cada edição inclui um link de cancelamento. Ao cancelar, o endereço deixa de receber novas edições; o registro mínimo é mantido para respeitar o pedido e impedir novos envios não solicitados.</p></section>
    <section><h2>Contato e lançamento</h2><p>O canal de contato do responsável pelo tratamento ainda precisa ser definido e publicado antes de abrir o cadastro ao público. Até lá, o fluxo de confirmação permanece desativado sem as configurações de envio.</p></section>
  </article></main>;
}
