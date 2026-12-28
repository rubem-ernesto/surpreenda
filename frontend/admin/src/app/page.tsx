'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  FolderTree,
  Package,
  Plus,
  ShoppingCart,
  Store,
  Truck,
} from 'lucide-react';
import { useAuth } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import { formatDate, formatMoney, ORDER_STATUS_META, PAYMENT_STATUS_META } from '@/lib/format';
import type { AdminStore, Category, Fulfillment, Order, PaginatedResult, Product } from '@/lib/types';

export default function AdminDashboardPage() {
  const { admin } = useAuth();
  const [counts, setCounts] = useState({
    products: 0,
    categories: 0,
    stores: 0,
    orders: 0,
    pendingFulfillments: 0,
  });
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [prodRes, catRes, storeRes, orderRes, fulRes] = await Promise.allSettled([
          apiRequest<PaginatedResult<Product>>('/admin/products', { auth: true, query: { page: 1, limit: 1 } }),
          apiRequest<PaginatedResult<Category>>('/admin/categories', { auth: true, query: { page: 1, limit: 1 } }),
          apiRequest<AdminStore[]>('/admin/stores', { auth: true }),
          apiRequest<PaginatedResult<Order>>('/admin/orders', { auth: true, query: { page: 1, limit: 5 } }),
          apiRequest<Fulfillment[]>('/admin/fulfillments', { auth: true, query: { status: 'PENDING' } }),
        ]);
        if (cancelled) return;
        setCounts({
          products: prodRes.status === 'fulfilled' ? prodRes.value.total ?? 0 : 0,
          categories: catRes.status === 'fulfilled' ? catRes.value.total ?? 0 : 0,
          stores: storeRes.status === 'fulfilled' && Array.isArray(storeRes.value) ? storeRes.value.length : 0,
          orders: orderRes.status === 'fulfilled' ? orderRes.value.total ?? 0 : 0,
          pendingFulfillments: fulRes.status === 'fulfilled' && Array.isArray(fulRes.value) ? fulRes.value.length : 0,
        });
        if (orderRes.status === 'fulfilled') setRecentOrders(orderRes.value.items ?? []);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const kpis = [
    { label: 'Produtos', value: counts.products, href: '/produtos', icon: Package },
    { label: 'Categorias', value: counts.categories, href: '/categorias', icon: FolderTree },
    { label: 'Lojas', value: counts.stores, href: '/lojas', icon: Store },
    { label: 'Pedidos', value: counts.orders, href: '/pedidos', icon: ShoppingCart },
    { label: 'Expedições pend.', value: counts.pendingFulfillments, href: '/expedicoes', icon: Truck },
  ];

  return (
    <div className="space-y-6">
      <section className="hero-forest flex flex-col gap-5 rounded-[22px] p-6 text-white shadow-[var(--shadow-hero)] sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-forest-200">
            {admin?.role === 'SUPER_ADMIN' ? 'Super Administrador' : 'Operador'}
          </p>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] sm:text-3xl">
            Olá, {admin?.fullName.split(' ')[0]}
          </h1>
          <p className="text-sm text-forest-50/85">
            Visão geral do catálogo, lojas parceiras e operações do marketplace.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/produtos/novo"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-forest-950 hover:bg-forest-50"
          >
            <Plus className="h-4 w-4" />
            Novo produto
          </Link>
          <Link
            href="/categorias"
            className="inline-flex h-11 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/18"
          >
            <FolderTree className="h-4 w-4" />
            Categorias
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link
              key={kpi.label}
              href={kpi.href}
              className="group rounded-[18px] border border-border-subtle bg-surface p-4 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-forest-300"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-secondary">{kpi.label}</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-forest-50 text-forest-700 group-hover:bg-forest-600 group-hover:text-white">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-extrabold tracking-[-0.03em] text-ink">
                {loading ? '…' : kpi.value}
              </p>
            </Link>
          );
        })}
      </div>

      <section className="rounded-[20px] border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-ink">Pedidos recentes</h2>
          <Link
            href="/pedidos"
            className="inline-flex items-center gap-1 text-xs font-bold text-forest-700 hover:underline"
          >
            Ver todos
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <p className="mt-4 text-sm text-ink-secondary">Nenhum pedido registado até ao momento.</p>
        ) : (
          <div className="mt-4 divide-y divide-border-subtle/70">
            {recentOrders.map((order) => {
              const oMeta = ORDER_STATUS_META[order.status];
              const pMeta = PAYMENT_STATUS_META[order.payment.status];
              return (
                <Link
                  key={order.id}
                  href={`/pedidos/${order.id}`}
                  className="flex flex-col gap-2 py-3.5 transition-colors hover:bg-canvas/50 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-ink">{order.orderNumber}</span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${oMeta.className}`}>
                        {oMeta.label}
                      </span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${pMeta.className}`}>
                        {pMeta.label}
                      </span>
                    </div>
                    <p className="text-xs text-ink-secondary">
                      {order.deliveryLocation.fullName} · {formatDate(order.placedAt)}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-ink">
                    {formatMoney(order.totalAmount, order.currency)}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
