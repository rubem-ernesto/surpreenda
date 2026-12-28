import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/providers';
import { SellerShell } from '@/components/seller-shell';

export const metadata: Metadata = {
  title: 'SURPREENDA Lojas — Portal do Vendedor',
  description: 'Gira as suas lojas, produtos, ofertas de fornecimento, imagens e expedições.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">
        <Providers>
          <SellerShell>{children}</SellerShell>
        </Providers>
      </body>
    </html>
  );
}
