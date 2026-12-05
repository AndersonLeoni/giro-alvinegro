import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Giro Alvinegro | Tudo sobre o Timão',
  description:
    'Portal independente em construção para acompanhar notícias do Corinthians com responsabilidade e contexto.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
