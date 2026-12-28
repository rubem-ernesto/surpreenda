'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Clock,
  Package,
  Plus,
  Store,
  Truck,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import { formatDate, formatMoney, FULFILLMENT_STATUS_META } from '@/lib/format';
import type { Fulfillment, Product } from '@/lib/types';

export default function DashboardPage() {
  const { activeStore, stores, storesLoading } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [fulfillments, setFulfillments] = useState<Fulfillment[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!activeStore) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [prodRes, fulRes] = await Promise.all([
          apiRequest<Product[]>(`/me/stores/${activeStore.id}/products`, {
            auth: true,
            query: { page: 1, limit: 100 },
          }),
          apiRequest<Fulfillment[]>(`/me/stores/${activeStore.id}/fulfillments`, {
            auth: true,
          }),
        ]);
        if (cancelled) return;
        setProducts(Array.isArray(prodRes) ? prodRes : []);
        setFulfillments(Array.isArray(fulRes) ? fulRes : []);
      } catch {
        // silent on dashboard summary
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeStore]);

  if (storesLoading) {
    return <div className="h-64 animate-pulse rounded-[22px] bg-surface-muted" />;
  }

  if (stores.length === 0 || !activeStore) {
    return (
      <div className="hero-forest rounded-[24px] p-8 text-white shadow-[var(--shadow-hero)] sm:p-10">
        <div className="max-w-xl space-y-4">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-[14px] bg-white/15 backdrop-blur-md">
            <Store className="h-6 w-6" />
          </span>
          <h1 className="text-3xl font-extrabold tracking-[-0.03em]">
            Crie a sua primeira loja
          </h1>
          <p className="text-sm leading-relaxed text-forest-100/85">
            Ainda não tem nenhuma loja associada à sua conta. Registe a sua loja em segundos — ela
            nasce inativa e fica visível na vitrine assim que for ativada pela administração.
          </p>
          <Link
            href="/lojas"
            className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-ink hover:bg-forest-50"
          >
            <Plus className="h-4 w-4" />
            Criar loja agora
          </Link>
        </div>
      </div>
    );
  }

  const pendingCount = fulfillments.filter((f) => f.status === 'PENDING').length;
  const shippedCount = fulfillments.filter((f) => f.status === 'SHIPPED').length;
  const deliveredCount = fulfillments.filter((f) => f.status === 'DELIVERED').length;

  return (
    <div className="space-y-6">
      {/* Header card */}
      <section className="hero-forest flex flex-col gap-5 rounded-[22px] p-6 text-white shadow-[var(--shadow-hero)] sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div className="space-y-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              activeStore.isActive
                ? 'bg-white/15 text-forest-100'
                : 'bg-amber-400/20 text-amber-100'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                activeStore.isActive ? 'bg-emerald-300' : 'bg-amber-300'
              }`}
            />
            {activeStore.isActive ? 'Loja ativa na vitrine' : 'Aguardando ativação do admin'}
          </span>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] sm:text-3xl">
            {activeStore.name}
          </h1>
          <p className="text-sm text-forest-100/80">
            Resumo rápido do seu catálogo, ofertas e expedições.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/produtos/novo"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-ink hover:bg-forest-50"
          >
            <Plus className="h-4 w-4" />
            Novo produto
          </Link>
          <Link
            href="/expedicoes"
            className="inline-flex h-11 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/18"
          >
            <Truck className="h-4 w-4" />
            Expedições
          </Link>
        </div>
      </section>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Produtos', value: loading ? '…' : products.length, icon: Package },
          { label: 'Pendentes', value: loading ? '…' : pendingCount, icon: Clock },
          { label: 'Enviadas', value: loading ? '…' : shippedCount, icon: Truck },
          { label: 'Entregues', value: loading ? '…' : deliveredCount, icon: CheckCircle2 },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-secondary">{kpi.label}</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-forest-50 text-forest-800">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-extrabold tracking-[-0.03em] text-ink">
                {kpi.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Recent Fulfillments */}
      <section className="rounded-[20px] border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-bold text-ink">Expedições recentes</h2>
          <Link
            href="/expedicoes"
            className="inline-flex items-center gap-1 text-xs font-semibold text-forest-800 hover:underline"
          >
            Ver todas
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {fulfillments.length === 0 ? (
          <p className="mt-4 text-sm text-ink-secondary">
            Ainda não existem expedições registadas para esta loja.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-border-subtle/70">
            {fulfillments.slice(0, 5).map((item) => {
              const meta = FULFILLMENT_STATUS_META[item.status];
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-bold text-ink">
                      {item.quantity}× {item.component.productNameSnapshot}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      Pedido {item.component.orderItem.order.orderNumber} ·{' '}
                      {formatDate(item.createdAt)} · SKU {item.supplierSku}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-ink">
                      {formatMoney(item.unitCostAmount * item.quantity, item.currency)}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.className}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
