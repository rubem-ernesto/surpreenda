'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, MapPin, Truck, X } from 'lucide-react';
import { useAuth, useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import {
  formatDate,
  formatMoney,
  FULFILLMENT_NEXT_TRANSITIONS,
  FULFILLMENT_STATUS_META,
  getErrorMessage,
} from '@/lib/format';
import type { Fulfillment, FulfillmentStatus } from '@/lib/types';

const FILTER_TABS: Array<{ value: '' | FulfillmentStatus; label: string }> = [
  { value: '', label: 'Todas' },
  { value: 'PENDING', label: 'Pendentes' },
  { value: 'SUBMITTED', label: 'Confirmadas' },
  { value: 'SHIPPED', label: 'Enviadas' },
  { value: 'DELIVERED', label: 'Entregues' },
  { value: 'CANCELLED', label: 'Canceladas' },
];

export default function FulfillmentsPage() {
  const { activeStore } = useAuth();
  const { notify } = useToast();

  const [items, setItems] = useState<Fulfillment[]>([]);
  const [statusFilter, setStatusFilter] = useState<'' | FulfillmentStatus>('');
  const [loading, setLoading] = useState(false);

  const [editing, setEditing] = useState<Fulfillment | null>(null);
  const [nextStatus, setNextStatus] = useState<FulfillmentStatus>('SUBMITTED');
  const [supplierOrderRef, setSupplierOrderRef] = useState('');
  const [trackingCode, setTrackingCode] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const loadFulfillments = useCallback(async () => {
    if (!activeStore) return;
    setLoading(true);
    try {
      const res = await apiRequest<Fulfillment[]>(
        `/me/stores/${activeStore.id}/fulfillments`,
        {
          auth: true,
          query: { status: statusFilter || undefined },
        },
      );
      setItems(Array.isArray(res) ? res : []);
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao carregar expedições.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [activeStore, statusFilter, notify]);

  useEffect(() => {
    void loadFulfillments();
  }, [loadFulfillments]);

  const openUpdate = (item: Fulfillment) => {
    const allowed = FULFILLMENT_NEXT_TRANSITIONS[item.status];
    setEditing(item);
    setNextStatus(allowed[0] ?? item.status);
    setSupplierOrderRef(item.supplierOrderRef || '');
    setTrackingCode(item.trackingCode || '');
    setTrackingUrl(item.trackingUrl || '');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStore || !editing) return;
    setSaving(true);
    try {
      await apiRequest(`/me/stores/${activeStore.id}/fulfillments/${editing.id}`, {
        method: 'PATCH',
        auth: true,
        body: {
          status: nextStatus,
          supplierOrderRef: supplierOrderRef.trim() || undefined,
          trackingCode: trackingCode.trim() || undefined,
          trackingUrl: trackingUrl.trim() || undefined,
        },
      });
      notify('Expedição atualizada!');
      setEditing(null);
      await loadFulfillments();
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao atualizar expedição.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!activeStore) {
    return (
      <div className="rounded-[20px] border border-dashed border-border-subtle bg-surface p-10 text-center">
        <p className="text-sm text-ink-secondary">
          Selecione ou crie uma loja em{' '}
          <Link href="/lojas" className="font-bold text-forest-800 hover:underline">
            Minhas lojas
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">
          Expedições
        </h1>
        <p className="text-sm text-ink-secondary">
          Atualize o estado de envio e códigos de rastreamento da loja{' '}
          <span className="font-semibold text-ink">{activeStore.name}</span>.
        </p>
      </div>

      {/* Status tabs */}
      <div className="flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value || 'all'}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                active
                  ? 'bg-ink text-white shadow-sm'
                  : 'border border-border-subtle bg-surface text-ink-secondary hover:border-forest-200 hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-[18px] bg-surface-muted" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-border-subtle bg-surface px-6 py-14 text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-[14px] bg-forest-50 text-forest-800">
            <Truck className="h-6 w-6" />
          </span>
          <h2 className="text-base font-bold text-ink">Nenhuma expedição encontrada</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            As expedições aparecem aqui após a confirmação de pagamento e preparação do pedido.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {items.map((item) => {
            const meta = FULFILLMENT_STATUS_META[item.status];
            const order = item.component.orderItem.order;
            const canTransition = FULFILLMENT_NEXT_TRANSITIONS[item.status].length > 0;
            return (
              <div
                key={item.id}
                className="flex flex-col gap-4 rounded-[18px] border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-ink">
                      {item.quantity}× {item.component.productNameSnapshot}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.className}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary">
                    Pedido <span className="font-semibold text-ink">{order.orderNumber}</span> · SKU{' '}
                    <span className="font-mono">{item.supplierSku}</span> · Custo:{' '}
                    <span className="font-semibold text-ink">
                      {formatMoney(item.unitCostAmount * item.quantity, item.currency)}
                    </span>{' '}
                    · {formatDate(item.createdAt)}
                  </p>
                  <p className="flex items-start gap-1.5 text-xs text-ink-secondary">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest-700" />
                    <span>
                      {order.recipientFullName} ({order.recipientPhone}) —{' '}
                      {order.recipientAddressLine}, {order.recipientMunicipality},{' '}
                      {order.recipientProvince}
                    </span>
                  </p>
                  {item.trackingCode && (
                    <p className="text-xs text-forest-900">
                      Tracking: <span className="font-mono font-bold">{item.trackingCode}</span>
                    </p>
                  )}
                </div>

                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={() => openUpdate(item)}
                    className={`h-10 rounded-full px-5 text-xs font-bold transition-all ${
                      canTransition
                        ? 'bg-ink text-white hover:bg-forest-900'
                        : 'border border-border-subtle bg-canvas text-ink hover:border-forest-200'
                    }`}
                  >
                    {canTransition ? 'Atualizar estado' : 'Ver / editar dados'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[22px] border border-border-subtle bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-ink">Atualizar expedição</h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-canvas"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-ink-secondary">
              {editing.component.productNameSnapshot} · Pedido{' '}
              {editing.component.orderItem.order.orderNumber}
            </p>

            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary">Estado</span>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as FulfillmentStatus)}
                  className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
                >
                  <option value={editing.status}>
                    {FULFILLMENT_STATUS_META[editing.status].label} (atual)
                  </option>
                  {FULFILLMENT_NEXT_TRANSITIONS[editing.status].map((st) => (
                    <option key={st} value={st}>
                      {FULFILLMENT_STATUS_META[st].label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary">
                  Referência interna do fornecedor (opcional)
                </span>
                <input
                  value={supplierOrderRef}
                  onChange={(e) => setSupplierOrderRef(e.target.value)}
                  className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary">
                  Código de rastreamento (opcional)
                </span>
                <input
                  value={trackingCode}
                  onChange={(e) => setTrackingCode(e.target.value)}
                  className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary">
                  Link de rastreamento HTTPS (opcional)
                </span>
                <input
                  type="url"
                  value={trackingUrl}
                  onChange={(e) => setTrackingUrl(e.target.value)}
                  placeholder="https://..."
                  className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="h-10 rounded-full px-4 text-xs font-semibold text-ink-secondary hover:bg-canvas"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-xs font-bold text-white hover:bg-forest-900 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
