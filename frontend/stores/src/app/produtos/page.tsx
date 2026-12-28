'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Package, Plus } from 'lucide-react';
import { MediaFrame } from '@/components/media-frame';
import { useAuth, useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import {
  formatMoney,
  getErrorMessage,
  getProductCoverUrl,
  PRODUCT_STATUS_META,
} from '@/lib/format';
import type { Product } from '@/lib/types';

export default function ProductsPage() {
  const { activeStore } = useAuth();
  const { notify } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!activeStore) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await apiRequest<Product[]>(`/me/stores/${activeStore.id}/products`, {
          auth: true,
          query: { page: 1, limit: 100 },
        });
        if (!cancelled) setProducts(Array.isArray(res) ? res : []);
      } catch (err) {
        if (!cancelled) notify(getErrorMessage(err, 'Erro ao carregar produtos.'), 'error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeStore, notify]);

  if (!activeStore) {
    return (
      <div className="rounded-[20px] border border-dashed border-border-subtle bg-surface p-10 text-center">
        <p className="text-sm text-ink-secondary">
          Crie ou selecione uma loja primeiro em{' '}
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">
            Produtos
          </h1>
          <p className="text-sm text-ink-secondary">
            Loja ativa: <span className="font-semibold text-ink">{activeStore.name}</span>
          </p>
        </div>

        <Link
          href="/produtos/novo"
          className="inline-flex h-11 w-fit items-center gap-2 rounded-full bg-ink px-5 text-sm font-bold text-white hover:bg-forest-900"
        >
          <Plus className="h-4 w-4" />
          Novo produto
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-[18px] bg-surface-muted" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-border-subtle bg-surface px-6 py-14 text-center">
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-[14px] bg-forest-50 text-forest-800">
            <Package className="h-6 w-6" />
          </span>
          <h2 className="text-base font-bold text-ink">Ainda sem produtos nesta loja</h2>
          <p className="mt-1 max-w-sm text-sm text-ink-secondary">
            Cadastre o primeiro produto, adicione imagens e configure os dados de fornecimento.
          </p>
          <Link
            href="/produtos/novo"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-forest-900"
          >
            <Plus className="h-4 w-4" />
            Adicionar produto
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {products.map((product) => {
            const meta = PRODUCT_STATUS_META[product.status];
            return (
              <Link
                key={product.id}
                href={`/produtos/${product.id}`}
                className="group flex items-center gap-4 rounded-[18px] border border-border-subtle bg-surface p-3 shadow-[var(--shadow-card)] transition-all hover:border-forest-200 hover:shadow-[var(--shadow-card-hover)] sm:p-4"
              >
                <div className="w-16 shrink-0 sm:w-20">
                  <MediaFrame
                    src={getProductCoverUrl(product.images)}
                    alt={product.name}
                    aspectClassName="aspect-square"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-sm font-bold text-ink sm:text-[15px]">
                      {product.name}
                    </h2>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${meta.className}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary">
                    {formatMoney(product.priceAmount, product.priceCurrency)} ·{' '}
                    {product.images.length}{' '}
                    {product.images.length === 1 ? 'imagem' : 'imagens'}
                    {product.isIndividuallySellable ? ' · Venda direta' : ' · Oculto da vitrine'}
                  </p>
                </div>

                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-canvas text-ink-secondary transition-all group-hover:bg-ink group-hover:text-white">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
