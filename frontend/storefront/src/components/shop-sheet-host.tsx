'use client';

import CartPanel from './cart-panel';
import OrdersPanel from './orders-panel';
import OrderDetailPanel from './order-detail-panel';
import { useShopSheet } from './shop-sheet-context';
import { Sheet } from './ui/sheet';

export function ShopSheetHost() {
  const { sheet, closeSheet } = useShopSheet();
  return (
    <Sheet open={Boolean(sheet)} onOpenChange={(open) => { if (!open) closeSheet(); }}
      title={sheet?.type === 'cart' ? 'Carrinho' : sheet?.orderId ? 'Detalhes do pedido' : 'Pedidos'}>
      {sheet && (
        <div key={sheet.type + (sheet.type === 'orders' ? sheet.orderId || '' : '')}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
          {sheet.type === 'cart' ? <CartPanel /> : sheet.orderId
            ? <OrderDetailPanel key={sheet.orderId} id={sheet.orderId} /> : <OrdersPanel />}
        </div>
      )}
    </Sheet>
  );
}
