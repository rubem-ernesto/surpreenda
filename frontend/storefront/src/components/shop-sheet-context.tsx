'use client';

import { usePathname } from 'next/navigation';
import React, { createContext, useContext, useEffect, useState } from 'react';

type ShopSheet = { type: 'cart' } | { type: 'orders'; orderId?: string } | null;
type ShopSheetContextValue = {
  sheet: ShopSheet;
  openCart: () => void;
  openOrders: (orderId?: string) => void;
  closeSheet: () => void;
};

const ShopSheetContext = createContext<ShopSheetContextValue | null>(null);

export function ShopSheetProvider({ children }: { children: React.ReactNode }) {
  const [sheet, setSheet] = useState<ShopSheet>(null);
  const pathname = usePathname();
  useEffect(() => {
    const url = new URL(window.location.href);
    const panel = url.searchParams.get('painel');
    if (panel === 'carrinho') setSheet({ type: 'cart' });
    if (panel === 'pedidos') setSheet({ type: 'orders', orderId: url.searchParams.get('pedido') || undefined });
    if (panel) {
      url.searchParams.delete('painel');
      url.searchParams.delete('pedido');
      window.history.replaceState(window.history.state, '', url);
    }
  }, [pathname]);
  return (
    <ShopSheetContext.Provider value={{
      sheet,
      openCart: () => setSheet({ type: 'cart' }),
      openOrders: (orderId) => setSheet({ type: 'orders', orderId }),
      closeSheet: () => setSheet(null),
    }}>{children}</ShopSheetContext.Provider>
  );
}

export function useShopSheet() {
  const context = useContext(ShopSheetContext);
  if (!context) throw new Error('useShopSheet requires ShopSheetProvider');
  return context;
}

export function ShopSheetTrigger({ target, children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  target: 'cart' | 'orders';
}) {
  const { openCart, openOrders } = useShopSheet();
  return <button type="button" {...props} onClick={() => target === 'cart' ? openCart() : openOrders()}>{children}</button>;
}
