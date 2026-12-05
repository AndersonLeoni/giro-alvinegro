import type { Metadata } from 'next';
import './globals.css';
import { SiteFooter } from '../components/site-footer';
import { SiteHeader } from '../components/site-header';

export const metadata: Metadata = {
  title: 'Giro Alvinegro — Tudo sobre o Timão. Em um só lugar.',
  description:
    'Portal independente para acompanhar o Corinthians com informação, origem clara e respeito por quem torce.',
  applicationName: 'Giro Alvinegro',
  openGraph: {
    title: 'Giro Alvinegro — Tudo sobre o Timão. Em um só lugar.',
    description: 'Cobertura independente do Corinthians, com informação e contexto.',
    locale: 'pt_BR',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
