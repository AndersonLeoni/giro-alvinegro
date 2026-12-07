import type { Metadata } from 'next';
import './globals.css';
import { SiteFooter } from '../components/site-footer';
import { SiteHeader } from '../components/site-header';

export const metadata: Metadata = {
  metadataBase: new URL((process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')),
  title: 'Giro Alvinegro — Tudo sobre o Timão. Em um só lugar.',
  description:
    'Portal independente para acompanhar o Corinthians com informação, origem clara e respeito por quem torce.',
  applicationName: 'Giro Alvinegro',
  openGraph: {
    title: 'Giro Alvinegro — Tudo sobre o Timão. Em um só lugar.',
    description: 'Cobertura independente do Corinthians, com informação e contexto.',
    locale: 'pt_BR',
    type: 'website',
    siteName: 'Giro Alvinegro',
  },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: 'Giro Alvinegro',
          url: (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, ''),
          logo: `${(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')}/images/giro-alvinegro-cover.svg`,
          description: 'Portal independente de notícias do Corinthians.',
        }).replaceAll('<', '\\u003c') }} />
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
