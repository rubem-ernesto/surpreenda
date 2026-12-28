'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Loader2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
} from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { MediaFrame } from '@/components/media-frame';
import { useAuth, useCart, useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import { formatMoney, getErrorMessage, getShippingRangeText } from '@/lib/format';
import type { Cart, Product, PublicStore, ShippingEstimate } from '@/lib/types';

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { setCart } = useCart();
  const { notify } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [store, setStore] = useState<PublicStore | null>(null);
  const [shipping, setShipping] = useState<ShippingEstimate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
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
        router.push('/carrinho');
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
            className="inline-flex items-center gap-2 rounded-full bg-forest-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-forest-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao catálogo
          </Link>
        }
      />
    );
  }

  const lineTotal = product.priceAmount * quantity;

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex h-10 items-center gap-2 rounded-full border border-border-subtle bg-surface px-4 text-sm font-semibold text-ink shadow-[var(--shadow-card)] transition-colors hover:border-forest-300"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </button>

      <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-10">
        {/* Framed photo gallery (preserving full photo backgrounds) */}
        <div className="space-y-3 lg:col-span-7">
          <div className="rounded-[22px] border border-border-subtle bg-surface p-3 shadow-[var(--shadow-card)]">
            <MediaFrame
              src={activeImage?.url ?? null}
              alt={activeImage?.altText || product.name}
              aspectClassName="aspect-[4/4] sm:aspect-[5/4]"
              className="rounded-[16px]"
            />
          </div>

          {sortedImages.length > 1 && (
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
              {sortedImages.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-[14px] border-2 bg-surface-muted transition-all ${
                    idx === activeImageIndex
                      ? 'border-forest-600 ring-2 ring-forest-200'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img.url}
                    alt={img.altText || `${product.name} ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase panel */}
        <div className="space-y-5 rounded-[22px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)] lg:sticky lg:top-28 lg:col-span-5 lg:p-7">
          {store && (
            <Link
              href={`/lojas/${store.id}`}
              className="inline-flex items-center gap-2 rounded-full bg-forest-50 px-3 py-1.5 text-xs font-bold text-forest-800 transition-colors hover:bg-forest-100"
            >
              <Store className="h-3.5 w-3.5" />
              {store.name}
            </Link>
          )}

          <div className="space-y-2">
            <h1 className="text-2xl leading-tight font-extrabold tracking-[-0.03em] text-ink sm:text-[28px]">
              {product.name}
            </h1>
            <p className="text-sm leading-relaxed whitespace-pre-line text-ink-secondary">
              {product.description}
            </p>
          </div>

          <div className="space-y-2.5">
            {shipping && (
              <div className="flex items-start gap-3 rounded-[14px] border border-forest-100 bg-forest-50/70 p-3.5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-white text-forest-700 shadow-xs">
                  <Truck className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-forest-950">Prazo estimado de entrega</p>
                  <p className="text-xs text-forest-800">
                    {getShippingRangeText(
                      shipping.handlingDays,
                      shipping.shippingMinDays,
                      shipping.shippingMaxDays,
                    )}{' '}
                    ({shipping.handlingDays}d de preparação)
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2.5 rounded-[14px] border border-border-subtle/80 bg-canvas/70 px-3.5 py-2.5 text-xs font-medium text-ink-secondary">
              <ShieldCheck className="h-4 w-4 shrink-0 text-forest-600" />
              Vendido por loja verificada com acompanhamento no seu pedido.
            </div>
          </div>

          <div className="h-px bg-border-subtle/80" />

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-ink-secondary">Preço unitário</p>
              <p className="text-2xl font-extrabold tracking-[-0.03em] text-ink">
                {formatMoney(product.priceAmount, product.priceCurrency)}
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-border-subtle bg-canvas p-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Diminuir quantidade"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-ink shadow-xs hover:bg-forest-50"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-7 text-center text-sm font-bold text-ink">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Aumentar quantidade"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-ink shadow-xs hover:bg-forest-50"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => void handleAddToCart(false)}
              disabled={adding}
              className={`flex h-12 w-full items-center justify-center gap-2 rounded-[13px] text-sm font-bold text-white shadow-sm transition-all active:scale-[0.99] disabled:opacity-70 ${
                added ? 'bg-forest-700' : 'bg-forest-600 hover:bg-forest-700'
              }`}
            >
              {adding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : added ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={2.5} />
                  Adicionado ao carrinho
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" />
                  Adicionar · {formatMoney(lineTotal, product.priceCurrency)}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleAddToCart(true)}
              disabled={adding}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[13px] bg-ink text-sm font-bold text-white transition-colors hover:bg-forest-950 disabled:opacity-70"
            >
              Comprar agora
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
