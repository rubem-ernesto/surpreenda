import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/providers';
import { ShopSheetProvider } from '@/components/shop-sheet-context';
import { ShopSheetHost } from '@/components/shop-sheet-host';
import { AppShell } from '@/components/app-shell';

export const metadata: Metadata = {
  title: 'SURPREENDA — Marketplace Online',
  description:
    'Descubra produtos de tecnologia, casa, moda, beleza e muito mais em lojas verificadas.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "(function(){try{var t=localStorage.getItem('surpreenda-theme');document.documentElement.dataset.theme=t==='dark'?'dark':'light'}catch(e){document.documentElement.dataset.theme='light'}})();" }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">
        <Providers>
          <ShopSheetProvider>
            <AppShell>{children}</AppShell>
            <ShopSheetHost />
          </ShopSheetProvider>
        </Providers>
      </body>
    </html>
  );
}
