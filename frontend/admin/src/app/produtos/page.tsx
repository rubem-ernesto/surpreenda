'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Archive, ArrowRight, Package, Plus, Search } from 'lucide-react';
import { MediaFrame } from '@/components/media-frame';
import { useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import {
  formatMoney,
  getErrorMessage,
  getProductCoverUrl,
  PRODUCT_STATUS_META,
} from '@/lib/format';
import type { AdminStore, Category, PaginatedResult, Product, ProductStatus } from '@/lib/types';

export default function AdminProductsPage() {
  const { notify } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [stores, setStores] = useState<AdminStore[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [storeId, setStoreId] = useState('');
  const [status, setStatus] = useState<'' | ProductStatus>('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const [catRes, storeRes] = await Promise.all([
          apiRequest<PaginatedResult<Category>>('/admin/categories', {
            auth: true,
            query: { page: 1, limit: 100 },
          }),
          apiRequest<AdminStore[]>('/admin/stores', { auth: true }),
        ]);
        setCategories(catRes.items ?? []);
        setStores(Array.isArray(storeRes) ? storeRes : []);
      } catch {
        // ignore
      }
    })();
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<PaginatedResult<Product>>('/admin/products', {
        auth: true,
        query: {
          page,
          limit: 20,
          search: search.trim() || undefined,
          categoryId: categoryId || undefined,
          storeId: storeId || undefined,
          status: status || undefined,
          sortBy: 'newest',
        },
      });
      setProducts(res.items ?? []);
      setTotal(res.total ?? 0);
      setTotalPages(Math.max(1, res.totalPages ?? 1));
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao carregar produtos.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryId, storeId, status, notify]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadProducts(), 200);
    return () => window.clearTimeout(t);
  }, [loadProducts]);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const storeMap = useMemo(() => new Map(stores.map((s) => [s.id, s.name])), [stores]);

  const handleArchive = async (e: React.MouseEvent, product: Product) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm(`Arquivar o produto "${product.name}"?`)) return;
    try {
      await apiRequest(`/admin/products/${product.id}`, { method: 'DELETE', auth: true });
      notify(`"${product.name}" arquivado.`);
      await loadProducts();
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao arquivar produto.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">
            Produtos
          </h1>
          <p className="text-sm text-ink-secondary">
            {total} {total === 1 ? 'produto registado' : 'produtos registados'} no catálogo.
          </p>
        </div>

        <Link
          href="/produtos/novo"
          className="inline-flex h-11 w-fit items-center gap-2 rounded-full bg-forest-600 px-5 text-sm font-bold text-white hover:bg-forest-700"
        >
          <Plus className="h-4 w-4" />
          Novo produto
        </Link>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-[18px] border border-border-subtle bg-surface p-4 shadow-[var(--shadow-card)] sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Pesquisar produto..."
            className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas pr-3 pl-9 text-sm outline-none focus:border-forest-500"
          />
        </div>

        <select
          value={storeId}
          onChange={(e) => {
            setStoreId(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-[11px] border border-border-subtle bg-canvas px-3 text-xs font-semibold outline-none focus:border-forest-500"
        >
          <option value="">Todas as lojas</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-[11px] border border-border-subtle bg-canvas px-3 text-xs font-semibold outline-none focus:border-forest-500"
        >
          <option value="">Todas as categorias</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as '' | ProductStatus);
            setPage(1);
          }}
          className="h-10 rounded-[11px] border border-border-subtle bg-canvas px-3 text-xs font-semibold outline-none focus:border-forest-500"
        >
          <option value="">Todos os estados</option>
          <option value="AVAILABLE">Disponíveis</option>
          <option value="UNAVAILABLE">Indisponíveis</option>
          <option value="ARCHIVED">Arquivados</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-22 animate-pulse rounded-[16px] bg-surface-muted" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center rounded-[20px] border border-dashed border-border-subtle bg-surface px-6 py-14 text-center">
          <Package className="mb-3 h-8 w-8 text-forest-700/60" />
          <p className="text-base font-bold text-ink">Nenhum produto encontrado</p>
          <p className="mt-1 text-sm text-ink-secondary">
            Crie um novo produto ou ajuste os filtros selecionados.
          </p>
          <Link
            href="/produtos/novo"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-forest-600 px-5 py-2.5 text-sm font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Criar produto
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-2.5">
            {products.map((product) => {
              const meta = PRODUCT_STATUS_META[product.status];
              return (
                <Link
                  key={product.id}
                  href={`/produtos/${product.id}`}
                  className="group flex items-center gap-4 rounded-[16px] border border-border-subtle bg-surface p-3 shadow-[var(--shadow-card)] transition-all hover:border-forest-300 sm:p-3.5"
                >
                  <div className="w-16 shrink-0">
                    <MediaFrame src={getProductCoverUrl(product.images)} alt={product.name} />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-sm font-bold text-ink">{product.name}</h2>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${meta.className}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <p className="truncate text-xs text-ink-secondary">
                      {storeMap.get(product.storeId) || 'Loja'} ·{' '}
                      {catMap.get(product.categoryId) || 'Categoria'} ·{' '}
                      <span className="font-bold text-ink">
                        {formatMoney(product.priceAmount, product.priceCurrency)}
                      </span>{' '}
                      · {product.images.length} img
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {product.status !== 'ARCHIVED' && (
                      <button
                        type="button"
                        onClick={(e) => void handleArchive(e, product)}
                        className="hidden h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-3 text-xs font-semibold text-ink-secondary hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 sm:inline-flex"
                      >
                        <Archive className="h-3.5 w-3.5" />
                        Arquivar
                      </button>
                    )}
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-canvas text-ink-secondary group-hover:bg-forest-600 group-hover:text-white">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-9 rounded-full border border-border-subtle bg-surface px-4 text-xs font-bold disabled:opacity-40"
              >
                Anterior
              </button>
              <span className="text-xs font-semibold text-ink-secondary">
                Página {page} de {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-9 rounded-full border border-border-subtle bg-surface px-4 text-xs font-bold disabled:opacity-40"
              >
                Seguinte
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
