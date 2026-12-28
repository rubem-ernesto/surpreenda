'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Truck, X } from 'lucide-react';
import { useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import {
  formatDate,
  formatMoney,
  FULFILLMENT_NEXT_TRANSITIONS,
  FULFILLMENT_STATUS_META,
  getErrorMessage,
} from '@/lib/format';
import type { Fulfillment, FulfillmentStatus } from '@/lib/types';

export default function AdminFulfillmentsPage() {
  const { notify } = useToast();
  const [items, setItems] = useState<Fulfillment[]>([]);
  const [statusFilter, setStatusFilter] = useState<'' | FulfillmentStatus>('');
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState<Fulfillment | null>(null);
  const [nextStatus, setNextStatus] = useState<FulfillmentStatus>('SUBMITTED');
  const [supplierOrderRef, setSupplierOrderRef] = useState('');
  const [trackingCode, setTrackingCode] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<Fulfillment[]>('/admin/fulfillments', {
        auth: true,
        query: { status: statusFilter || undefined },
      });
      setItems(Array.isArray(res) ? res : []);
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao carregar expedições.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, notify]);

  useEffect(() => {
    void load();
  }, [load]);

  const openModal = (f: Fulfillment) => {
    const allowed = FULFILLMENT_NEXT_TRANSITIONS[f.status];
    setEditing(f);
    setNextStatus(allowed[0] ?? f.status);
    setSupplierOrderRef(f.supplierOrderRef || '');
    setTrackingCode(f.trackingCode || '');
    setTrackingUrl(f.trackingUrl || '');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await apiRequest(`/admin/fulfillments/${editing.id}`, {
        method: 'PATCH',
        auth: true,
        body: {
          status: nextStatus,
          supplierOrderRef: supplierOrderRef.trim() || undefined,
          trackingCode: trackingCode.trim() || undefined,
          trackingUrl: trackingUrl.trim() || undefined,
        },
      });
      setEditing(null);
      notify('Expedição atualizada!');
      await load();
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao atualizar expedição.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">
            Expedições
          </h1>
          <p className="text-sm text-ink-secondary">
            Acompanhe e atualize expedições de todas as lojas.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as '' | FulfillmentStatus)}
          className="h-10 rounded-[11px] border border-border-subtle bg-surface px-3 text-xs font-semibold outline-none"
        >
          <option value="">Todos os estados</option>
          <option value="PENDING">Pendentes</option>
          <option value="SUBMITTED">Submetidas</option>
          <option value="SHIPPED">Enviadas</option>
          <option value="DELIVERED">Entregues</option>
          <option value="CANCELLED">Canceladas</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-[16px] bg-surface-muted" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-border-subtle bg-surface p-12 text-center">
          <Truck className="mx-auto mb-3 h-8 w-8 text-forest-700/60" />
          <p className="text-sm font-semibold text-ink">Nenhuma expedição encontrada</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const meta = FULFILLMENT_STATUS_META[item.status];
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 rounded-[16px] border border-border-subtle bg-surface p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-ink">
                      {item.quantity}× {item.component.productNameSnapshot}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${meta.className}`}>
                      {meta.label}
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary">
                    {item.supplier?.name || 'Loja'} · Pedido{' '}
                    <span className="font-semibold text-ink">
                      {item.component.orderItem.order.orderNumber}
                    </span>{' '}
                    · SKU {item.supplierSku} ·{' '}
                    {formatMoney(item.unitCostAmount * item.quantity, item.currency)} ·{' '}
                    {formatDate(item.createdAt)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openModal(item)}
                  className="h-9 shrink-0 rounded-full bg-forest-600 px-4 text-xs font-bold text-white hover:bg-forest-700"
                >
                  Atualizar
                </button>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[22px] border border-border-subtle bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-ink">Atualizar expedição</h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-canvas"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as FulfillmentStatus)}
                className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none"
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
              <input
                value={supplierOrderRef}
                onChange={(e) => setSupplierOrderRef(e.target.value)}
                placeholder="Referência do fornecedor"
                className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none"
              />
              <input
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value)}
                placeholder="Código de tracking"
                className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none"
              />
              <input
                type="url"
                value={trackingUrl}
                onChange={(e) => setTrackingUrl(e.target.value)}
                placeholder="URL de rastreamento (https://...)"
                className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="h-10 rounded-full px-4 text-xs font-semibold text-ink-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex h-10 items-center gap-2 rounded-full bg-forest-600 px-5 text-xs font-bold text-white"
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
