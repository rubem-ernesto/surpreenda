'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  Headphones,
  Layers,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Store,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { MediaFrame } from '@/components/media-frame';
import { ProductCard } from '@/components/product-card';
import { apiRequest, STORES_APP_URL } from '@/lib/api';
import { formatMoney, getErrorMessage, getProductCoverUrl } from '@/lib/format';
import type { Category, PaginatedResult, Product, PublicStore } from '@/lib/types';

type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'name_asc';

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Mais recentes',
  price_asc: 'Menor preço',
  price_desc: 'Maior preço',
  name_asc: 'Ordem alfabética (A–Z)',
};

function CatalogContent() {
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
  const [total, setTotal] = useState(0);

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
          apiRequest<PaginatedResult<Category>>('/categories', { query: { page: 1, limit: 50 } }),
          apiRequest<PublicStore[]>('/stores', { query: { page: 1, limit: 24 } }),
        ]);
        if (cancelled) return;
        setCategories(catRes.items ?? []);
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
      setTotal(res.total ?? 0);
      setTotalPages(Math.max(1, res.totalPages ?? 1));
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar o catálogo.'));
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

  const featuredProduct = useMemo(
    () => products.find((p) => p.images.length > 0) ?? products[0] ?? null,
    [products],
  );

  const activeFiltersCount =
    (selectedStoreId ? 1 : 0) + (minPrice ? 1 : 0) + (maxPrice ? 1 : 0);

  const clearAllFilters = () => {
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
      {/* Elaborated Bento Marketplace Hero */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Main vivid emerald banner */}
        <div className="hero-forest relative overflow-hidden rounded-[22px] p-6 text-white shadow-[var(--shadow-hero)] sm:p-9 lg:col-span-8">
          <div className="relative z-10 grid h-full items-center gap-6 sm:grid-cols-12">
            <div className="space-y-4 sm:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/12 px-3 py-1 text-[11px] font-bold tracking-wide text-forest-50 backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-forest-300" />
                Marketplace multi-categoria
              </span>

              <h1 className="text-3xl leading-[1.08] font-extrabold tracking-[-0.03em] sm:text-4xl lg:text-[42px]">
                Tudo o que precisa, reunido num só lugar.
              </h1>

              <p className="max-w-md text-sm leading-relaxed text-forest-50/90">
                Compare produtos de lojas verificadas, encomende com segurança e acompanhe cada
                etapa da entrega em tempo real.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#catalogo"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-forest-950 shadow-sm transition-all hover:bg-forest-50 active:scale-[0.98]"
                >
                  Explorar produtos
                  <ArrowRight className="h-4 w-4" />
                </a>
                <Link
                  href="/lojas"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:bg-white/18"
                >
                  <Store className="h-4 w-4" />
                  Ver lojas
                </Link>
              </div>
            </div>

            <div className="sm:col-span-5">
              {featuredProduct ? (
                <Link
                  href={`/produtos/${featuredProduct.id}`}
                  className="group mx-auto block max-w-[270px] rounded-[18px] border border-white/20 bg-white p-2.5 text-ink shadow-2xl transition-transform duration-300 hover:-translate-y-1 sm:ml-auto"
                >
                  <MediaFrame
                    src={getProductCoverUrl(featuredProduct.images)}
                    alt={featuredProduct.name}
                    aspectClassName="aspect-[4/3]"
                    badge={
                      <span className="rounded-full bg-forest-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-xs">
                        Destaque
                      </span>
                    }
                  />
                  <div className="space-y-1 px-1.5 pt-2.5 pb-1">
                    <p className="truncate text-[11px] font-semibold text-forest-700">
                      {storeMap.get(featuredProduct.storeId) || 'Loja verificada'}
                    </p>
                    <p className="truncate text-sm font-bold text-ink">{featuredProduct.name}</p>
                    <p className="text-[15px] font-extrabold text-ink">
                      {formatMoney(featuredProduct.priceAmount, featuredProduct.priceCurrency)}
                    </p>
                  </div>
                </Link>
              ) : (
                <div className="mx-auto grid max-w-[260px] grid-cols-2 gap-2.5 sm:ml-auto">
                  {['Tecnologia', 'Casa', 'Moda', 'Beleza'].map((label) => (
                    <div
                      key={label}
                      className="rounded-[16px] border border-white/15 bg-white/12 p-4 text-center backdrop-blur-md"
                    >
                      <Tag className="mx-auto mb-2 h-5 w-5 text-forest-200" />
                      <p className="text-xs font-bold text-white">{label}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right stacked promotional cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
          <div className="hero-accent flex flex-col justify-between gap-4 rounded-[22px] p-6 text-white shadow-[var(--shadow-card)]">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-forest-300">
                <Store className="h-3.5 w-3.5" />
                Lojas parceiras
              </span>
              <h2 className="text-xl font-extrabold tracking-[-0.02em]">
                {stores.length > 0
                  ? `${stores.length} ${stores.length === 1 ? 'loja ativa' : 'lojas ativas'} no catálogo`
                  : 'Compre direto das melhores lojas'}
              </h2>
              <p className="text-xs text-forest-100/80">
                Vendedores verificados com stock real e envio rastreável.
              </p>
            </div>
            <Link
              href="/lojas"
              className="inline-flex w-fit items-center gap-1.5 rounded-full bg-forest-500 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-forest-400"
            >
              Explorar lojas
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-[22px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)]">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-forest-700">
                <Layers className="h-3.5 w-3.5" />
                Venda connosco
              </span>
              <h2 className="text-lg font-extrabold tracking-[-0.02em] text-ink">
                Abra a sua loja em minutos
              </h2>
              <p className="text-xs text-ink-secondary">
                Publique o seu catálogo e gira pedidos através do nosso portal de lojas.
              </p>
            </div>
            <a
              href={STORES_APP_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-fit items-center gap-1.5 rounded-full border border-forest-200 bg-forest-50 px-4 py-2 text-xs font-bold text-forest-800 transition-colors hover:bg-forest-100"
            >
              Ir para o Portal de Lojas
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* Store Trust / Benefits Strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            icon: Truck,
            title: 'Envio acompanhado',
            desc: 'Rastreamento por item no seu pedido',
          },
          {
            icon: ShieldCheck,
            title: 'Lojas verificadas',
            desc: 'Cada loja é aprovada pela plataforma',
          },
          {
            icon: Tag,
            title: 'Preços transparentes',
            desc: 'Valores claros em AOA sem surpresas',
          },
          {
            icon: Headphones,
            title: 'Suporte dedicado',
            desc: 'Equipa pronta para ajudar na compra',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="flex items-center gap-3 rounded-[16px] border border-border-subtle/80 bg-surface px-4 py-3.5 shadow-[var(--shadow-card)]"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-forest-50 text-forest-700">
                <Icon className="h-[18px] w-[18px]" strokeWidth={2.1} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-ink">{item.title}</p>
                <p className="truncate text-[11px] text-ink-secondary">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Category Discovery Tiles */}
      {categories.length > 0 && (
        <section className="space-y-3.5">
          <div className="flex items-end justify-between">
            <h2 className="text-lg font-extrabold tracking-[-0.02em] text-ink sm:text-xl">
              Navegar por categoria
            </h2>
            {selectedCategoryId && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryId('');
                  setPage(1);
                }}
                className="text-xs font-bold text-forest-700 hover:underline"
              >
                Mostrar todas
              </button>
            )}
          </div>
          <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            <button
              type="button"
              onClick={() => {
                setSelectedCategoryId('');
                setPage(1);
              }}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all ${
                selectedCategoryId === ''
                  ? 'bg-forest-600 text-white shadow-sm'
                  : 'border border-border-subtle bg-surface text-ink-secondary hover:border-forest-300 hover:text-ink'
              }`}
            >
              Todos os produtos
            </button>
            {categories.map((cat) => {
              const active = selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategoryId(cat.id);
                    setPage(1);
                  }}
                  className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all ${
                    active
                      ? 'bg-forest-600 text-white shadow-sm'
                      : 'border border-border-subtle bg-surface text-ink-secondary hover:border-forest-300 hover:text-ink'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Catalog Section */}
      <section id="catalogo" className="scroll-mt-32 space-y-5">
        <div className="flex flex-col gap-3 rounded-[18px] border border-border-subtle bg-surface p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-extrabold tracking-[-0.02em] text-ink sm:text-xl">
              {selectedCategoryId
                ? categoryMap.get(selectedCategoryId) || 'Categoria'
                : 'Catálogo completo'}
            </h2>
            <p className="text-xs text-ink-secondary">
              {loading
                ? 'A carregar produtos…'
                : `${total} ${total === 1 ? 'produto encontrado' : 'produtos encontrados'}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mobile search input */}
            <div className="relative flex-1 sm:w-56 sm:flex-initial">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Filtrar por nome..."
                className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas pr-8 pl-9 text-xs text-ink outline-none focus:border-forest-500 focus:bg-surface"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-muted hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortOption);
                setPage(1);
              }}
              aria-label="Ordenar produtos"
              className="h-10 rounded-[11px] border border-border-subtle bg-canvas px-3 text-xs font-semibold text-ink outline-none focus:border-forest-500"
            >
              {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
                <option key={key} value={key}>
                  {SORT_LABELS[key]}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className={`relative inline-flex h-10 items-center gap-1.5 rounded-[11px] border px-3.5 text-xs font-bold transition-all ${
                filtersOpen || activeFiltersCount > 0
                  ? 'border-forest-600 bg-forest-600 text-white'
                  : 'border-border-subtle bg-canvas text-ink hover:border-forest-300'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filtros
              {activeFiltersCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-forest-800">
                  {activeFiltersCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Advanced filter drawer */}
        {filtersOpen && (
          <div className="grid gap-4 rounded-[18px] border border-border-subtle bg-surface p-4 shadow-[var(--shadow-card)] sm:grid-cols-3">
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
          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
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
            title="Não foi possível carregar o catálogo"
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
            <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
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
