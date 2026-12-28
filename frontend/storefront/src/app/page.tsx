'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  Search,
  SlidersHorizontal,
  Store,
} from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { ProductCard } from '@/components/product-card';
import { Card } from '@/components/ui/card';
import { buttonVariants } from '@/components/ui/button';
import { apiRequest, STORES_APP_URL } from '@/lib/api';
import { loadCategories } from '@/lib/categories';
import { CategorySelect } from '@/components/category-select';
import { getErrorMessage } from '@/lib/format';
import type { Category, PaginatedResult, Product, PublicStore } from '@/lib/types';

type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'name_asc';

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Mais recentes',
  price_asc: 'Menor preço',
  price_desc: 'Maior preço',
  name_asc: 'Ordem alfabética (A–Z)',
};

function CatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlSearch = searchParams.get('search') || '';
  const urlCategory = searchParams.get('categoria') || '';

  const [categories, setCategories] = useState<Category[]>([]);
  const [stores, setStores] = useState<PublicStore[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedCategoryId, setSelectedCategoryId] = useState(urlCategory);
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [searchInput, setSearchInput] = useState(urlSearch);
  const [appliedSearch, setAppliedSearch] = useState(urlSearch);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    setSearchInput(urlSearch);
    setAppliedSearch(urlSearch);
    setPage(1);
  }, [urlSearch]);

  useEffect(() => {
    setSelectedCategoryId(urlCategory);
    setPage(1);
  }, [urlCategory]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [catRes, storeRes] = await Promise.all([
          loadCategories(),
          apiRequest<PublicStore[]>('/stores', { query: { page: 1, limit: 24 } }),
        ]);
        if (cancelled) return;
        setCategories(catRes);
        setStores(Array.isArray(storeRes) ? storeRes : []);
      } catch {
        // non-blocking
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const minMinor =
        minPrice && Number(minPrice) > 0 ? Math.round(Number(minPrice) * 100) : undefined;
      const maxMinor =
        maxPrice && Number(maxPrice) > 0 ? Math.round(Number(maxPrice) * 100) : undefined;

      const res = await apiRequest<PaginatedResult<Product>>('/products', {
        query: {
          page,
          limit: 12,
          categoryId: selectedCategoryId || undefined,
          storeId: selectedStoreId || undefined,
          search: appliedSearch || undefined,
          sortBy,
          minPrice: minMinor,
          maxPrice: maxMinor,
        },
      });
      setProducts(res.items ?? []);
      setTotalPages(Math.max(1, res.totalPages ?? 1));
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar os produtos.'));
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [page, selectedCategoryId, selectedStoreId, appliedSearch, sortBy, minPrice, maxPrice]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const categoryMap = useMemo(
    () => new Map(categories.map((cat) => [cat.id, cat.name])),
    [categories],
  );
  const storeMap = useMemo(
    () => new Map(stores.map((store) => [store.id, store.name])),
    [stores],
  );

  const activeFiltersCount =
    (selectedStoreId ? 1 : 0) + (minPrice ? 1 : 0) + (maxPrice ? 1 : 0);

  const clearAllFilters = () => {
    router.replace('/#catalogo', { scroll: false });
    setSelectedCategoryId('');
    setSelectedStoreId('');
    setSearchInput('');
    setAppliedSearch('');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('newest');
    setPage(1);
  };

  return (
    <div className="space-y-8">
      {/* Seller invitation */}
      <section className="seller-hero relative isolate flex min-h-[390px] items-center overflow-hidden sm:min-h-[440px] lg:min-h-[460px]">
        <div className="seller-hero-inner mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card className="seller-hero-card w-full max-w-[390px] gap-0 rounded-[20px] border-white/70 p-6 shadow-[var(--shadow-dock)] sm:p-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-50 px-3 py-1.5 text-xs font-bold text-forest-800">
            <Store className="h-4 w-4" />
            Para vendedores
          </span>
          <h1 className="mt-4 text-3xl font-extrabold leading-[1.1] tracking-[-0.04em] text-ink sm:text-4xl">
            A sua loja merece surpreender.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
            Mostre os seus produtos a mais clientes. Crie a sua loja na Surpreenda e comece a vender.
          </p>
          <a
            href={STORES_APP_URL}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants() + ' mt-5 w-full'}
          >
            Quero vender
            <ArrowRight className="h-4 w-4" />
          </a>
          <a href="#catalogo" className="mt-3 block rounded-md py-2 text-center text-sm font-semibold text-forest-700 hover:underline">
            Explorar produtos
          </a>
        </Card>
        </div>
      </section>

      <section id="catalogo" className="scroll-mt-32 space-y-5">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as SortOption);
              setPage(1);
            }}
            aria-label="Ordenar produtos"
            className="h-9 rounded-full border border-border-subtle bg-surface px-3 text-xs font-semibold text-ink"
          >
            {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
              <option key={key} value={key}>{SORT_LABELS[key]}</option>
            ))}
          </select>
          <button
            type="button"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((prev) => !prev)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold ${
              filtersOpen || activeFiltersCount > 0
                ? 'border-forest-600 bg-forest-600 text-white'
                : 'border-border-subtle bg-surface text-ink'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filtros
            {activeFiltersCount > 0 && <span>{activeFiltersCount}</span>}
          </button>
        </div>

        {/* Advanced filter drawer */}
        {filtersOpen && (
          <div className="grid gap-4 rounded-[18px] border border-border-subtle bg-surface p-4 shadow-[var(--shadow-card)] sm:grid-cols-3">
            <CategorySelect
              categories={categories}
              value={selectedCategoryId}
              allowEmpty
              confirmLabel="Aplicar categoria"
              onChange={(id) => {
                const params = new URLSearchParams(searchParams.toString());
                if (id) params.set('categoria', id);
                else params.delete('categoria');
                router.push('/?' + params.toString() + '#catalogo');
              }}
            />

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Loja</span>
              <select
                value={selectedStoreId}
                onChange={(e) => {
                  setSelectedStoreId(e.target.value);
                  setPage(1);
                }}
                className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm text-ink outline-none focus:border-forest-500"
              >
                <option value="">Todas as lojas</option>
                {stores.map((store) => (
                  <option key={store.id} value={store.id}>
                    {store.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Preço mín. (AOA)</span>
              <input
                type="number"
                min="0"
                step="100"
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setPage(1);
                }}
                placeholder="Ex: 2500"
                className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Preço máx. (AOA)</span>
              <input
                type="number"
                min="0"
                step="100"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
                placeholder="Ex: 50000"
                className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
              />
            </label>

            <div className="flex items-center justify-end gap-2 sm:col-span-3">
              <button
                type="button"
                onClick={clearAllFilters}
                className="rounded-full px-4 py-1.5 text-xs font-semibold text-ink-secondary hover:bg-canvas hover:text-ink"
              >
                Limpar tudo
              </button>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="rounded-full bg-forest-600 px-5 py-1.5 text-xs font-bold text-white hover:bg-forest-700"
              >
                Aplicar filtros
              </button>
            </div>
          </div>
        )}

        {/* Product grid */}
        {loading ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="animate-pulse rounded-[18px] border border-border-subtle bg-surface p-2.5"
              >
                <div className="aspect-square rounded-[14px] bg-surface-muted" />
                <div className="space-y-2.5 px-1.5 pt-3 pb-1">
                  <div className="h-3 w-1/3 rounded-full bg-surface-muted" />
                  <div className="h-4 w-4/5 rounded-full bg-surface-muted" />
                  <div className="h-5 w-1/2 rounded-full bg-surface-muted" />
                  <div className="h-9 w-full rounded-[11px] bg-surface-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <EmptyState
            icon={Search}
            title="Não foi possível carregar os produtos"
            description={error}
            action={
              <button
                type="button"
                onClick={() => void loadProducts()}
                className="rounded-full bg-forest-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-forest-700"
              >
                Tentar novamente
              </button>
            }
          />
        ) : products.length === 0 ? (
          <EmptyState
            icon={Search}
            title="Nenhum produto encontrado"
            description="Ajuste a pesquisa, escolha outra categoria ou limpe os filtros aplicados."
            action={
              <button
                type="button"
                onClick={clearAllFilters}
                className="rounded-full bg-forest-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-forest-700"
              >
                Limpar filtros
              </button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  categoryName={categoryMap.get(product.categoryId)}
                  storeName={storeMap.get(product.storeId)}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-4">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-10 rounded-full border border-border-subtle bg-surface px-4 text-xs font-bold text-ink hover:border-forest-300 disabled:opacity-40"
                >
                  Anterior
                </button>
                <span className="px-3 text-xs font-semibold text-ink-secondary">
                  Página {page} de {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-10 rounded-full border border-border-subtle bg-surface px-4 text-xs font-bold text-ink hover:border-forest-300 disabled:opacity-40"
                >
                  Seguinte
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Featured Stores Grid */}
      {stores.length > 0 && (
        <section className="space-y-4 pt-2">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-lg font-extrabold tracking-[-0.02em] text-ink sm:text-xl">
                Lojas em destaque
              </h2>
              <p className="text-xs text-ink-secondary">
                Visite diretamente a vitrine de cada loja verificada.
              </p>
            </div>
            <Link
              href="/lojas"
              className="inline-flex items-center gap-1 text-xs font-bold text-forest-700 hover:underline"
            >
              Ver todas
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {stores.slice(0, 8).map((store) => (
              <Link
                key={store.id}
                href={`/lojas/${store.id}`}
                className="group flex items-center justify-between gap-3 rounded-[16px] border border-border-subtle bg-surface p-4 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-forest-300 hover:shadow-[var(--shadow-card-hover)]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-forest-50 text-forest-700 transition-colors group-hover:bg-forest-600 group-hover:text-white">
                    <Store className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">{store.name}</p>
                    <p className="text-[11px] text-ink-secondary">Ver catálogo</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-forest-700" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function CatalogPage() {
  return (
    <Suspense fallback={<div className="h-80 animate-pulse rounded-[22px] bg-surface-muted" />}>
      <CatalogContent />
    </Suspense>
  );
}
