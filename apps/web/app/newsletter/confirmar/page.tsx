import type { Metadata } from 'next';
import { NewsletterTokenAction } from '../../../components/newsletter-token-action';

export const metadata: Metadata = { title: 'Confirmar inscrição | Giro Alvinegro', robots: { index: false, follow: false } };

export default async function ConfirmNewsletterPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = '' } = await searchParams;
  return <main className="inner-page" id="conteudo"><section className="site-container newsletter-token-page"><p className="eyebrow eyebrow-red">RESUMO DO TIMÃO</p><h1>Confirme sua inscrição.</h1><p>Confira o pedido de cadastro. A inscrição só será ativada depois que você confirmar abaixo.</p><NewsletterTokenAction token={token} action="confirm" /></section></main>;
}
