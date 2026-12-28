'use client';

import { useShopSheet } from '@/components/shop-sheet-context';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { MediaFrame } from '@/components/media-frame';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ProductCard } from '@/components/product-card';
import { useAuth, useCart, useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import { loadCategories, rootCategoryId } from '@/lib/categories';
import { formatMoney, getErrorMessage, getShippingRangeText } from '@/lib/format';
import type { Cart, PaginatedResult, Product, PublicStore, ShippingEstimate } from '@/lib/types';

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { openCart } = useShopSheet();
  const { user } = useAuth();
  const { setCart } = useCart();
  const { notify } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [store, setStore] = useState<PublicStore | null>(null);
  const [shipping, setShipping] = useState<ShippingEstimate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [related, setRelated] = useState<Product[]>([]);
  const [subcategories, setSubcategories] = useState<Array<{ name: string; products: Product[] }>>([]);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const prod = await apiRequest<Product>(`/products/${params.id}`);
        if (cancelled) return;
        setProduct(prod);
        setActiveImageIndex(0);

        const [storeRes, shipRes] = await Promise.allSettled([
          apiRequest<PublicStore>(`/stores/${prod.storeId}`),
          apiRequest<ShippingEstimate>(`/stores/${prod.storeId}/products/${prod.id}/shipping`),
        ]);
        if (cancelled) return;
        if (storeRes.status === 'fulfilled') setStore(storeRes.value);
        if (shipRes.status === 'fulfilled') setShipping(shipRes.value);
        setRelated([]);
        setSubcategories([]);
        const getCategoryProducts = async (categoryId: string) => {
          const result = await apiRequest<PaginatedResult<Product>>('/products', {
            query: { categoryId, exactCategory: true, limit: 8, page: 1 },
          });
          return (result.items ?? []).filter((item) => item.id !== prod.id);
        };
        void getCategoryProducts(prod.categoryId).then((items) => {
          if (!cancelled) setRelated(items);
        }).catch(() => {});
        void loadCategories().then(async (categories) => {
          const root = rootCategoryId(prod.categoryId, categories);
          const anchor = categories.some((category) => category.parentId === prod.categoryId)
            ? prod.categoryId : root;
          if (!anchor) return;
          const first = categories.filter((category) => category.parentId === anchor);
          const firstIds = new Set(first.map((category) => category.id));
          const second = categories.filter((category) => category.parentId && firstIds.has(category.parentId));
          const levels = [first, second];
          const sections: Array<{ name: string; products: Product[] }> = [];
          for (const level of levels) {
            const products: Product[] = [];
            // Limit simultaneous requests while checking each category at this level.
            const candidates = level.filter((category) => category.id !== prod.categoryId);
            for (let index = 0; index < candidates.length && products.length < 8; index += 5) {
              const batch = await Promise.all(candidates.slice(index, index + 5).map(async (category) => {
                const items = await getCategoryProducts(category.id).catch(() => [] as Product[]);
                return items.map((item) => ({ ...item, categoryId: category.id }));
              }));
              products.push(...batch.flat());
            }
            if (products.length) sections.push({ name: level === first ? 'Produtos de subcategorias' : 'Produtos de subcategorias de segundo nível', products: products.slice(0, 8) });
          }
          if (!cancelled) setSubcategories(sections);
        }).catch(() => {});
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, 'Produto não encontrado.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  const sortedImages = useMemo(() => {
    if (!product) return [];
    return [...product.images].sort((a, b) => a.sortOrder - b.sortOrder);
  }, [product]);

  const activeImage = sortedImages[activeImageIndex] ?? sortedImages[0] ?? null;

  const handleAddToCart = async (goToCart = false) => {
    if (!product) return;
    if (!user) {
      notify('Entre na sua conta para adicionar ao carrinho.', 'error');
      router.push(`/entrar?next=${encodeURIComponent(`/produtos/${product.id}`)}`);
      return;
    }

    setAdding(true);
    try {
      const updated = await apiRequest<Cart>('/cart/items/product', {
        method: 'POST',
        auth: true,
        body: { productId: product.id, quantity },
      });
      setCart(updated);
      setAdded(true);
      notify(`${quantity}× "${product.name}" adicionado ao carrinho.`);
      if (goToCart) {
        openCart();
      } else {
        window.setTimeout(() => setAdded(false), 1800);
      }
    } catch (err) {
      notify(getErrorMessage(err, 'Não foi possível adicionar ao carrinho.'), 'error');
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-9 w-28 animate-pulse rounded-full bg-surface-muted" />
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="aspect-[4/4] animate-pulse rounded-[22px] bg-surface-muted lg:col-span-7" />
          <div className="space-y-4 rounded-[22px] bg-surface p-6 lg:col-span-5">
            <div className="h-4 w-1/3 animate-pulse rounded-full bg-surface-muted" />
            <div className="h-8 w-4/5 animate-pulse rounded-full bg-surface-muted" />
            <div className="h-24 w-full animate-pulse rounded-[14px] bg-surface-muted" />
            <div className="h-12 w-full animate-pulse rounded-full bg-surface-muted" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Produto indisponível"
        description={error || 'Este produto pode ter sido removido ou está temporariamente inativo.'}
        action={
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-md bg-forest-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-forest-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao catálogo
          </Link>
        }
      />
    );
  }

  const lineTotal = product.priceAmount * quantity;

  const galleryImages = activeImage
    ? [activeImage, ...sortedImages.filter((image) => image.id !== activeImage.id)].slice(0, 5)
    : [];

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => router.back()}>
        <ArrowLeft className="size-4" /> Voltar
      </Button>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(290px,1fr)] lg:gap-8">
        <div className="min-w-0 space-y-3">
          {galleryImages.length > 1 ? (
            <div className="grid aspect-[5/4] grid-cols-4 grid-rows-2 gap-1 overflow-hidden rounded-lg bg-surface-muted">
              {galleryImages.map((image, index) => (
                <button
                  key={image.id}
                  type="button"
                  aria-label={`Ver fotografia ${sortedImages.findIndex((item) => item.id === image.id) + 1}`}
                  onClick={() => setActiveImageIndex(sortedImages.findIndex((item) => item.id === image.id))}
                  className={`min-h-0 overflow-hidden bg-surface ${index === 0 ? 'col-span-2 row-span-2' : galleryImages.length === 2 ? 'col-span-2 row-span-2' : galleryImages.length === 3 ? 'row-span-2' : galleryImages.length === 4 && index === 3 ? 'col-span-2' : ''}`}
                >
                  <img src={image.url} alt={image.altText || product.name} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : (
            <MediaFrame src={activeImage?.url ?? null} alt={activeImage?.altText || product.name}
              aspectClassName="aspect-[5/4]" className="rounded-lg" />
          )}
          {sortedImages.length > 5 && (
            <div className="flex gap-2 overflow-x-auto">
              {sortedImages.map((image, index) => (
                <button key={image.id} type="button" onClick={() => setActiveImageIndex(index)}
                  aria-label={`Ver fotografia ${index + 1}`}
                  className={`size-16 shrink-0 overflow-hidden border-2 ${index === activeImageIndex ? 'border-forest-600' : 'border-border-subtle'}`}>
                  <img src={image.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
          <nav aria-label="Localização do produto" className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
            <Link href="/" className="underline">Início</Link>
            <span>/</span>
            <Link href="/#catalogo" className="underline">Produtos</Link>
            <span>/</span>
            <span>{product.name}</span>
          </nav>
        </div>

        <Card className="gap-0 rounded-lg p-4 shadow-none sm:p-5">
          <h1 className="text-xl font-bold leading-tight text-ink sm:text-2xl">{product.name}</h1>
          {store && (
            <Link href={`/lojas/${store.id}`} className="mt-2 text-sm font-semibold text-forest-700 underline">
              {store.name}
            </Link>
          )}
          <p className="mt-4 text-2xl font-extrabold text-ink">
            {formatMoney(product.priceAmount, product.priceCurrency)}
          </p>
          <div className="my-4 h-px bg-border-subtle" />
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink-secondary">{product.description}</p>
          <div className="my-4 h-px bg-border-subtle" />
          {shipping && (
            <div className="mb-4 flex items-start gap-2 text-sm text-ink-secondary">
              <Truck className="mt-0.5 size-4 shrink-0 text-forest-700" />
              <div>
                <p className="font-semibold text-ink">Entrega estimada</p>
                <p>{getShippingRangeText(shipping.handlingDays, shipping.shippingMinDays, shipping.shippingMaxDays)}</p>
              </div>
            </div>
          )}
          <div className="mb-4 flex items-center gap-3">
            <span className="text-sm font-medium text-ink-secondary">Quantidade</span>
            <Button variant="outline" size="sm" aria-label="Diminuir quantidade" disabled={quantity <= 1}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}><Minus className="size-4" /></Button>
            <span className="text-sm font-bold">{quantity}</span>
            <Button variant="outline" size="sm" aria-label="Aumentar quantidade"
              onClick={() => setQuantity((q) => q + 1)}><Plus className="size-4" /></Button>
          </div>
          <div className="space-y-2">
            <Button className="w-full" disabled={adding} onClick={() => void handleAddToCart(true)}>
              {adding ? <Loader2 className="size-4 animate-spin" /> : 'Comprar agora'}
            </Button>
            <Button variant="outline" className="w-full" disabled={adding} onClick={() => void handleAddToCart()}>
              {added ? <Check className="size-4" /> : <ShoppingBag className="size-4" />}
              {added ? 'Adicionado ao carrinho' : `Adicionar ao carrinho · ${formatMoney(lineTotal, product.priceCurrency)}`}
            </Button>
          </div>
        </Card>
      </div>

      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-ink">Produtos da mesma categoria</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {related.map((item) => <ProductCard key={item.id} product={item} />)}
          </div>
        </section>
      )}
      {subcategories.map((section) => (
        <section key={section.name} className="space-y-4">
          <h2 className="text-lg font-bold text-ink">{section.name}</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {section.products.map((item) => <ProductCard key={item.id} product={item} />)}
          </div>
        </section>
      ))}
    </div>
  );
}
