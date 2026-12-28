'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useShopSheet } from '@/components/shop-sheet-context';
import {
  ArrowLeft,
  ExternalLink,
  Loader2,
  MapPin,
  PackageCheck,
  Truck,
} from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { useAuth, useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import {
  DELIVERY_STATUS_META,
  formatDate,
  formatDateShort,
  formatMoney,
  FULFILLMENT_STATUS_META,
  getErrorMessage,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from '@/lib/format';
import type { Order, TrackingRecord } from '@/lib/types';

export default function OrderDetailPanel({ id }: { id: string }) {
  const { openOrders, closeSheet } = useShopSheet();
  const { user, ready } = useAuth();
  const { notify } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [tracking, setTracking] = useState<TrackingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [orderRes, trackRes] = await Promise.allSettled([
        apiRequest<Order>(`/orders/${id}`, { auth: true }),
        apiRequest<TrackingRecord[]>(`/orders/${id}/tracking`, { auth: true }),
      ]);
      if (orderRes.status === 'fulfilled') {
        setOrder(orderRes.value);
      } else {
        throw orderRes.reason;
      }
      if (trackRes.status === 'fulfilled' && Array.isArray(trackRes.value)) {
        setTracking(trackRes.value);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Pedido não encontrado.'));
    } finally {
      setLoading(false);
    }
  }, [user, id]);

  useEffect(() => {
    if (user) void loadOrder();
  }, [user, loadOrder]);

  const handleCancel = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      const updated = await apiRequest<Order>(`/orders/${order.id}/cancel`, {
        method: 'POST',
        auth: true,
      });
      setOrder(updated);
      notify('Pedido cancelado com sucesso.');
    } catch (err) {
      notify(getErrorMessage(err, 'Não foi possível cancelar o pedido.'), 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (!ready || loading) {
    return <div className="h-96 animate-pulse rounded-[22px] bg-surface-muted" />;
  }

  if (!user) {
    return (
      <EmptyState
        icon={PackageCheck}
        title="Autenticação necessária"
        description="Entre na sua conta para ver os detalhes deste pedido."
        action={
          <Link
            onClick={closeSheet} href={`/entrar?next=${encodeURIComponent(`/pedidos/${id}`)}`}
            className="rounded-md bg-ink px-5 py-2.5 text-sm font-semibold text-white"
          >
            Entrar
          </Link>
        }
      />
    );
  }

  if (error || !order) {
    return (
      <EmptyState
        icon={PackageCheck}
        title="Pedido indisponível"
        description={error || 'Não foi possível carregar este pedido.'}
        action={
          <button
            type="button"
            onClick={() => openOrders()}
            className="rounded-md bg-ink px-5 py-2.5 text-sm font-semibold text-white"
          >
            Voltar aos pedidos
          </button>
        }
      />
    );
  }

  const orderMeta = ORDER_STATUS_META[order.status];
  const payMeta = PAYMENT_STATUS_META[order.payment.status];
  const deliveryMeta = DELIVERY_STATUS_META[order.deliveryStatus];

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => openOrders()}
        className="inline-flex h-10 items-center gap-2 rounded-md border border-border-subtle bg-surface px-4 text-sm font-semibold text-ink shadow-[var(--shadow-card)] hover:border-forest-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Todos os pedidos
      </button>

      <div className="flex flex-col gap-4 rounded-[22px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-extrabold tracking-[-0.02em] text-ink sm:text-2xl">
              {order.orderNumber}
            </h1>
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${orderMeta.className}`}>
              {orderMeta.label}
            </span>
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${payMeta.className}`}>
              {payMeta.label}
            </span>
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${deliveryMeta.className}`}>
              {deliveryMeta.label}
            </span>
          </div>
          <p className="text-xs text-ink-secondary">
            Criado em {formatDate(order.placedAt)} · Entrega agendada:{' '}
            <span className="font-semibold text-ink">
              {formatDateShort(order.scheduledDeliveryDate)}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <p className="text-2xl font-extrabold tracking-[-0.03em] text-ink">
            {formatMoney(order.totalAmount, order.currency)}
          </p>
          {order.status === 'PENDING' && (
            <button
              type="button"
              onClick={handleCancel}
              disabled={cancelling}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
            >
              {cancelling && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Cancelar pedido
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          {/* Items */}
          <section className="rounded-[20px] border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
            <h2 className="text-base font-bold text-ink">Itens do pedido</h2>
            <div className="mt-4 divide-y divide-border-subtle/70">
              {order.items.map((item) => (
                <div key={item.id} className="space-y-1.5 py-4 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-ink">
                        {item.quantity}× {item.titleSnapshot}
                      </p>
                      <p className="text-xs text-ink-secondary">
                        Unitário: {formatMoney(item.unitPriceAmount, item.currency)}
                      </p>
                    </div>
                    <span className="text-sm font-extrabold text-ink">
                      {formatMoney(item.lineTotalAmount, item.currency)}
                    </span>
                  </div>
                  {item.customMessage && (
                    <p className="rounded-[12px] bg-forest-50/70 px-3 py-2 text-xs italic text-forest-900">
                      Dedicatória: “{item.customMessage}”
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Tracking */}
          <section className="rounded-[20px] border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-forest-800" />
              <h2 className="text-base font-bold text-ink">Rastreamento de expedição</h2>
            </div>

            {tracking.length === 0 ? (
              <p className="mt-3 text-sm text-ink-secondary">
                Ainda não há registos de expedição para este pedido. Assim que o pagamento for
                confirmado e a loja preparar o envio, o estado aparecerá aqui.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {tracking.map((rec) => {
                  const meta = FULFILLMENT_STATUS_META[rec.status];
                  return (
                    <div
                      key={rec.id}
                      className="flex flex-col gap-2 rounded-[14px] border border-border-subtle bg-canvas p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="text-sm font-bold text-ink">
                          {rec.quantity}× {rec.component.productNameSnapshot}
                        </p>
                        {rec.trackingCode && (
                          <p className="mt-0.5 text-xs text-ink-secondary">
                            Código de envio:{' '}
                            <span className="font-mono font-semibold text-ink">
                              {rec.trackingCode}
                            </span>
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.className}`}
                        >
                          {meta.label}
                        </span>
                        {rec.trackingUrl && (
                          <a
                            href={rec.trackingUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-md bg-ink px-3 py-1 text-xs font-semibold text-white hover:bg-forest-900"
                          >
                            Acompanhar
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-5 lg:col-span-4">
          {/* Recipient */}
          <section className="rounded-[20px] border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-forest-800" />
              <h2 className="text-base font-bold text-ink">Entrega</h2>
            </div>
            <div className="mt-3 space-y-1 text-sm text-ink-secondary">
              <p className="font-bold text-ink">{order.deliveryLocation.fullName}</p>
              <p>{order.deliveryLocation.addressLine}</p>
              <p>
                {order.deliveryLocation.municipality}, {order.deliveryLocation.province}
              </p>
              <p>{order.deliveryLocation.phone}</p>
              {order.deliveryLocation.deliveryNotes && (
                <p className="pt-1 text-xs italic text-ink-muted">
                  Nota: {order.deliveryLocation.deliveryNotes}
                </p>
              )}
            </div>
          </section>

          {/* Payment */}
          <section className="rounded-[20px] border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)]">
            <h2 className="text-base font-bold text-ink">Pagamento</h2>
            <div className="mt-3 space-y-1.5 text-sm text-ink-secondary">
              <p>{order.payment.methodDescription}</p>
              <p className="font-bold text-ink">
                {formatMoney(order.payment.amount, order.payment.currency)}
              </p>
              {order.payment.externalReference && (
                <p className="text-xs">Ref.: {order.payment.externalReference}</p>
              )}
              {order.payment.notes && <p className="text-xs">{order.payment.notes}</p>}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
