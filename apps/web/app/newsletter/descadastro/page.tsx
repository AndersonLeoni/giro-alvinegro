import type { Metadata } from 'next';
import { NewsletterTokenAction } from '../../../components/newsletter-token-action';

export const metadata: Metadata = { title: 'Cancelar newsletter | Giro Alvinegro', robots: { index: false, follow: false } };

export default async function UnsubscribeNewsletterPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = '' } = await searchParams;
  return <main className="inner-page" id="conteudo"><section className="site-container newsletter-token-page"><p className="eyebrow eyebrow-red">RESUMO DO TIMÃO</p><h1>Cancelar inscrição.</h1><p>Confirme abaixo se deseja deixar de receber as edições do Giro Alvinegro.</p><NewsletterTokenAction token={token} action="unsubscribe" /></section></main>;
}
