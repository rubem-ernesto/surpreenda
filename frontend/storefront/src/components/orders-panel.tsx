'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useShopSheet } from '@/components/shop-sheet-context';
import { ArrowRight, PackageCheck } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { useAuth } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import {
  formatDate,
  formatMoney,
  getErrorMessage,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from '@/lib/format';
import type { Order, PaginatedResult } from '@/lib/types';

export default function OrdersPage() {
  const { user, ready } = useAuth();
  const { openOrders, closeSheet } = useShopSheet();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiRequest<PaginatedResult<Order>>('/orders', {
          auth: true,
          query: { page: 1, limit: 30 },
        });
        if (!cancelled) setOrders(res.items ?? []);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, 'Erro ao carregar pedidos.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!ready) {
    return <div className="h-64 animate-pulse rounded-[22px] bg-surface-muted" />;
  }

  if (!user) {
    return (
      <EmptyState
        icon={PackageCheck}
        title="Entre para acompanhar os seus pedidos"
        description="Consulte o estado de pagamento, preparação e envio de cada encomenda."
        action={
          <Link
            onClick={closeSheet} href="/entrar?next=%2Fpedidos"
            className="inline-flex items-center gap-2 rounded-md bg-ink px-6 py-2.5 text-sm font-bold text-white"
          >
            Entrar na conta
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">
          Os meus pedidos
        </h1>
        <p className="text-sm text-ink-secondary">Histórico e acompanhamento das suas compras.</p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-24 animate-pulse rounded-[18px] bg-surface-muted" />
          ))}
        </div>
      ) : error ? (
        <EmptyState icon={PackageCheck} title="Erro ao carregar" description={error} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={PackageCheck}
          title="Ainda não efetuou nenhum pedido"
          description="Quando concluir a sua primeira compra, poderá acompanhá-la aqui."
          action={
            <Link
              onClick={closeSheet} href="/"
              className="rounded-md bg-ink px-5 py-2.5 text-sm font-semibold text-white"
            >
              Explorar catálogo
            </Link>
          }
        />
      ) : (
        <div className="space-y-3.5">
          {orders.map((order) => {
            const orderMeta = ORDER_STATUS_META[order.status];
            const payMeta = PAYMENT_STATUS_META[order.payment.status];
            return (
              <button
                type="button"
                key={order.id}
                onClick={() => openOrders(order.id)}
                className="group flex flex-col gap-3 text-left rounded-[18px] border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)] transition-all hover:border-forest-200 hover:shadow-[var(--shadow-card-hover)] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-ink">{order.orderNumber}</span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${orderMeta.className}`}
                    >
                      {orderMeta.label}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${payMeta.className}`}
                    >
                      {payMeta.label}
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary">
                    Realizado em {formatDate(order.placedAt)} ·{' '}
                    {order.items.length} {order.items.length === 1 ? 'item' : 'itens'} · Para{' '}
                    <span className="font-semibold text-ink">{order.deliveryLocation.fullName}</span>
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <span className="text-base font-extrabold text-ink">
                    {formatMoney(order.totalAmount, order.currency)}
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-canvas text-ink-secondary transition-all group-hover:bg-ink group-hover:text-white">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
