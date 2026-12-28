'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Loader2, Truck, XCircle } from 'lucide-react';
import { useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import {
  DELIVERY_STATUS_META,
  formatDate,
  formatMoney,
  getErrorMessage,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from '@/lib/format';
import type { Order } from '@/lib/types';

export default function AdminOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const { notify } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [refInput, setRefInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [busy, setBusy] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<Order>(`/admin/orders/${params.id}`, { auth: true });
      setOrder(data);
      setRefInput(data.payment.externalReference || '');
      setNotesInput(data.payment.notes || '');
    } catch (err) {
      notify(getErrorMessage(err, 'Pedido não encontrado.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [params.id, notify]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const updatePayment = async (status: 'CONFIRMED' | 'REJECTED') => {
    if (!order) return;
    setBusy(true);
    try {
      await apiRequest(`/admin/orders/${order.id}/payment`, {
        method: 'PATCH',
        auth: true,
        body: {
          status,
          externalReference: refInput.trim() || null,
          notes: notesInput.trim() || null,
        },
      });
      notify(status === 'CONFIRMED' ? 'Pagamento confirmado!' : 'Pagamento recusado.');
      await loadOrder();
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao atualizar pagamento.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const prepareFulfillments = async () => {
    if (!order) return;
    setBusy(true);
    try {
      await apiRequest(`/admin/orders/${order.id}/fulfillments/prepare`, {
        method: 'POST',
        auth: true,
      });
      notify('Expedições preparadas com sucesso!');
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao preparar expedições.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const markDelivered = async () => {
    if (!order) return;
    setBusy(true);
    try {
      await apiRequest(`/admin/orders/${order.id}/delivery`, {
        method: 'PATCH',
        auth: true,
        body: { deliveryStatus: 'DELIVERED' },
      });
      notify('Pedido marcado como entregue.');
      await loadOrder();
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao atualizar entrega.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="h-96 animate-pulse rounded-[22px] bg-surface-muted" />;
  if (!order) return null;

  const oMeta = ORDER_STATUS_META[order.status];
  const pMeta = PAYMENT_STATUS_META[order.payment.status];
  const dMeta = DELIVERY_STATUS_META[order.deliveryStatus];

  return (
    <div className="space-y-6">
      <Link
        href="/pedidos"
        className="inline-flex h-10 items-center gap-2 rounded-full border border-border-subtle bg-surface px-4 text-sm font-semibold text-ink hover:border-forest-300"
      >
        <ArrowLeft className="h-4 w-4" />
        Pedidos
      </Link>

      <div className="flex flex-col gap-4 rounded-[22px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold text-ink">{order.orderNumber}</h1>
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${oMeta.className}`}>
              {oMeta.label}
            </span>
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${pMeta.className}`}>
              Pag.: {pMeta.label}
            </span>
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${dMeta.className}`}>
              {dMeta.label}
            </span>
          </div>
          <p className="text-xs text-ink-secondary">Realizado em {formatDate(order.placedAt)}</p>
        </div>
        <p className="text-2xl font-extrabold text-ink">
          {formatMoney(order.totalAmount, order.currency)}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <section className="rounded-[20px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)]">
            <h2 className="text-base font-bold text-ink">Itens</h2>
            <div className="mt-4 divide-y divide-border-subtle/70">
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-sm font-bold text-ink">
                      {item.quantity}× {item.titleSnapshot}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      Unit.: {formatMoney(item.unitPriceAmount, item.currency)}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-ink">
                    {formatMoney(item.lineTotalAmount, item.currency)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[20px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)]">
            <h2 className="text-base font-bold text-ink">Entrega</h2>
            <div className="mt-3 space-y-1 text-sm text-ink-secondary">
              <p className="font-bold text-ink">{order.deliveryLocation.fullName}</p>
              <p>{order.deliveryLocation.addressLine}</p>
              <p>
                {order.deliveryLocation.municipality}, {order.deliveryLocation.province}
              </p>
              <p>{order.deliveryLocation.phone}</p>
            </div>
            {order.deliveryStatus !== 'DELIVERED' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void markDelivered()}
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-forest-600 px-5 text-xs font-bold text-white hover:bg-forest-700 disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                Marcar como entregue
              </button>
            )}
          </section>
        </div>

        <div className="space-y-5 lg:col-span-5">
          <section className="space-y-4 rounded-[20px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)]">
            <h2 className="text-base font-bold text-ink">Gestão de pagamento</h2>
            <p className="text-xs text-ink-secondary">{order.payment.methodDescription}</p>
            <input
              value={refInput}
              onChange={(e) => setRefInput(e.target.value)}
              placeholder="Referência externa (ex: MCX-12345)"
              className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
            />
            <textarea
              rows={2}
              value={notesInput}
              onChange={(e) => setNotesInput(e.target.value)}
              placeholder="Notas internas de validação..."
              className="w-full rounded-[11px] border border-border-subtle bg-canvas p-3 text-sm outline-none focus:border-forest-500"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void updatePayment('CONFIRMED')}
                className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-forest-600 text-xs font-bold text-white hover:bg-forest-700 disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                Confirmar
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void updatePayment('REJECTED')}
                className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
              >
                <XCircle className="h-3.5 w-3.5" />
                Recusar
              </button>
            </div>
          </section>

          <section className="space-y-3 rounded-[20px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-forest-700" />
              <h2 className="text-base font-bold text-ink">Expedições</h2>
            </div>
            <p className="text-xs text-ink-secondary">
              Após confirmar o pagamento, prepare as expedições por loja fornecedora.
            </p>
            <button
              type="button"
              disabled={busy || order.payment.status !== 'CONFIRMED'}
              onClick={() => void prepareFulfillments()}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink text-xs font-bold text-white hover:bg-forest-800 disabled:opacity-45"
            >
              <Truck className="h-4 w-4" />
              Preparar expedições
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
