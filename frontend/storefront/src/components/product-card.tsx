'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Loader2, ShoppingBag, Store } from 'lucide-react';
import { MediaFrame } from '@/components/media-frame';
import { useAuth, useCart, useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import { formatMoney, getErrorMessage, getProductCoverUrl } from '@/lib/format';
import type { Cart, Product } from '@/lib/types';

interface ProductCardProps {
  product: Product;
  categoryName?: string;
  storeName?: string;
}

export function ProductCard({ product, categoryName, storeName }: ProductCardProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { setCart } = useCart();
  const { notify } = useToast();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const coverUrl = getProductCoverUrl(product.images);

  const handleQuickAdd = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();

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
        body: { productId: product.id, quantity: 1 },
      });
      setCart(updated);
      setAdded(true);
      notify(`"${product.name}" adicionado ao carrinho.`);
      window.setTimeout(() => setAdded(false), 1400);
    } catch (error) {
      notify(getErrorMessage(error, 'Não foi possível adicionar ao carrinho.'), 'error');
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="group flex flex-col rounded-[18px] border border-border-subtle/80 bg-surface p-2.5 shadow-[var(--shadow-card)] transition-all duration-300 hover:-translate-y-0.5 hover:border-forest-300 hover:shadow-[var(--shadow-card-hover)]">
      <Link href={`/produtos/${product.id}`} className="block">
        <MediaFrame
          src={coverUrl}
          alt={product.images[0]?.altText || product.name}
          aspectClassName="aspect-[4/4]"
          badge={
            categoryName ? (
              <span className="rounded-full bg-surface/92 px-2.5 py-1 text-[10.5px] font-bold text-forest-900 shadow-xs backdrop-blur-sm">
                {categoryName}
              </span>
            ) : null
          }
        />
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-3 px-1.5 pt-3 pb-1">
        <div className="space-y-1">
          {storeName && (
            <p className="inline-flex max-w-full items-center gap-1 text-[11px] font-semibold text-forest-700">
              <Store className="h-3 w-3 shrink-0" />
              <span className="truncate">{storeName}</span>
            </p>
          )}
          <Link href={`/produtos/${product.id}`} className="block">
            <h3 className="line-clamp-2 min-h-[2.5em] text-[14px] leading-snug font-semibold text-ink transition-colors group-hover:text-forest-700">
              {product.name}
            </h3>
          </Link>
        </div>

        <div className="space-y-2.5">
          <p className="text-[17px] font-extrabold tracking-[-0.02em] text-ink">
            {formatMoney(product.priceAmount, product.priceCurrency)}
          </p>

          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={adding}
            className={`flex h-9 w-full items-center justify-center gap-1.5 rounded-[11px] text-xs font-bold transition-all active:scale-[0.98] disabled:opacity-70 ${
              added
                ? 'bg-forest-600 text-white'
                : 'bg-forest-50 text-forest-800 hover:bg-forest-600 hover:text-white'
            }`}
          >
            {adding ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : added ? (
              <>
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                Adicionado
              </>
            ) : (
              <>
                <ShoppingBag className="h-3.5 w-3.5" strokeWidth={2.2} />
                Adicionar
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
