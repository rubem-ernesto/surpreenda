'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ShoppingBag, Store } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { ProductCard } from '@/components/product-card';
import { apiRequest } from '@/lib/api';
import { getErrorMessage } from '@/lib/format';
import type { PaginatedResult, Product, PublicStore } from '@/lib/types';

export default function StoreDetailPage() {
  const params = useParams<{ id: string }>();
  const [store, setStore] = useState<PublicStore | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [storeRes, prodRes] = await Promise.all([
          apiRequest<PublicStore>(`/stores/${params.id}`),
          apiRequest<PaginatedResult<Product>>('/products', {
            query: { storeId: params.id, page: 1, limit: 48, sortBy: 'newest' },
          }),
        ]);
        if (cancelled) return;
        setStore(storeRes);
        setProducts(prodRes.items ?? []);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, 'Loja não encontrada ou inativa.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-32 animate-pulse rounded-[22px] bg-surface-muted" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="aspect-[3/4] animate-pulse rounded-[18px] bg-surface-muted" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !store) {
    return (
      <EmptyState
        icon={Store}
        title="Loja indisponível"
        description={error || 'Não foi possível encontrar esta loja.'}
        action={
          <Link
            href="/lojas"
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar às lojas
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/lojas"
        className="inline-flex h-10 items-center gap-2 rounded-full border border-border-subtle bg-surface px-4 text-sm font-semibold text-ink shadow-[var(--shadow-card)] hover:border-forest-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Todas as lojas
      </Link>

      <section className="hero-forest flex flex-col gap-4 rounded-[22px] p-6 text-white shadow-[var(--shadow-hero)] sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[16px] bg-white/15 text-white backdrop-blur-md">
            <Store className="h-7 w-7" />
          </span>
          <div>
            <p className="text-xs font-semibold text-forest-200">Loja verificada</p>
            <h1 className="text-2xl font-extrabold tracking-[-0.03em] sm:text-3xl">
              {store.name}
            </h1>
          </div>
        </div>
        <span className="w-fit rounded-full bg-white/12 px-4 py-1.5 text-xs font-semibold text-forest-100 backdrop-blur-md">
          {products.length} {products.length === 1 ? 'produto' : 'produtos'}
        </span>
      </section>

      {products.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Esta loja ainda não tem produtos disponíveis"
          description="Explore outras lojas ou volte mais tarde."
          action={
            <Link
              href="/"
              className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white"
            >
              Ver catálogo geral
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} storeName={store.name} />
          ))}
        </div>
      )}
    </div>
  );
}
