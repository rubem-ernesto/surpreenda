'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ShoppingCart } from 'lucide-react';
import { useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import {
  formatDate,
  formatMoney,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  getErrorMessage,
} from '@/lib/format';
import type { Order, OrderStatus, PaginatedResult, PaymentStatus } from '@/lib/types';

export default function AdminOrdersPage() {
  const { notify } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState<'' | OrderStatus>('');
  const [paymentStatus, setPaymentStatus] = useState<'' | PaymentStatus>('');
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<PaginatedResult<Order>>('/admin/orders', {
        auth: true,
        query: {
          page: 1,
          limit: 50,
          status: status || undefined,
          paymentStatus: paymentStatus || undefined,
        },
      });
      setOrders(res.items ?? []);
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao carregar pedidos.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [status, paymentStatus, notify]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">
            Pedidos
          </h1>
          <p className="text-sm text-ink-secondary">
            Confirme pagamentos e prepare expedições dos clientes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as '' | OrderStatus)}
            className="h-10 rounded-[11px] border border-border-subtle bg-surface px-3 text-xs font-semibold outline-none"
          >
            <option value="">Todos os pedidos</option>
            <option value="PENDING">Pendentes</option>
            <option value="CONFIRMED">Confirmados</option>
            <option value="CANCELLED">Cancelados</option>
          </select>
          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value as '' | PaymentStatus)}
            className="h-10 rounded-[11px] border border-border-subtle bg-surface px-3 text-xs font-semibold outline-none"
          >
            <option value="">Todos os pagamentos</option>
            <option value="PENDING">Pag. pendente</option>
            <option value="CONFIRMED">Pag. confirmado</option>
            <option value="REJECTED">Pag. recusado</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-22 animate-pulse rounded-[16px] bg-surface-muted" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-border-subtle bg-surface p-12 text-center">
          <ShoppingCart className="mx-auto mb-3 h-8 w-8 text-forest-700/60" />
          <p className="text-sm font-semibold text-ink">Nenhum pedido encontrado</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {orders.map((order) => {
            const oMeta = ORDER_STATUS_META[order.status];
            const pMeta = PAYMENT_STATUS_META[order.payment.status];
            return (
              <Link
                key={order.id}
                href={`/pedidos/${order.id}`}
                className="group flex flex-col gap-3 rounded-[16px] border border-border-subtle bg-surface p-4 shadow-[var(--shadow-card)] transition-all hover:border-forest-300 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-ink">{order.orderNumber}</span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${oMeta.className}`}>
                      {oMeta.label}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${pMeta.className}`}>
                      Pag.: {pMeta.label}
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary">
                    {order.deliveryLocation.fullName} ({order.deliveryLocation.municipality}) ·{' '}
                    {formatDate(order.placedAt)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-base font-extrabold text-ink">
                    {formatMoney(order.totalAmount, order.currency)}
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-canvas text-ink-secondary group-hover:bg-forest-600 group-hover:text-white">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
