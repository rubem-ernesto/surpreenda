'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Loader2, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
    <Card className="group relative gap-0 overflow-hidden rounded-lg border border-border-subtle bg-surface shadow-xs">
      <div className="relative">
      <Link href={`/produtos/${product.id}`} className="block">
        <MediaFrame
          src={coverUrl}
          alt={product.images[0]?.altText || product.name}
          aspectClassName="aspect-[3/5]"
          className="rounded-none"
        />
      </Link>
      <Button
        size="icon"
        variant="outline"
        onClick={handleQuickAdd}
        disabled={adding}
        aria-label={`Adicionar ${product.name} ao carrinho`}
        className="absolute right-2 bottom-2 border-0 shadow-sm"
      >
        {adding ? <Loader2 className="size-4 animate-spin" /> : added ? <Check className="size-4" /> : <ShoppingCart className="size-[18px]" />}
      </Button>
      </div>
      <CardContent className="space-y-1.5 px-3 pt-3 pb-3">
        <Link href={`/produtos/${product.id}`} className="block">
          <h3 className="line-clamp-2 text-[13px] leading-snug font-medium text-ink group-hover:text-forest-700 sm:text-sm">
            {product.name}
          </h3>
        </Link>
        <p className="text-base font-extrabold tracking-tight text-ink sm:text-lg">
          {formatMoney(product.priceAmount, product.priceCurrency)}
        </p>
        {(storeName || categoryName) && (
          <p className="truncate text-xs text-ink-secondary">{storeName || categoryName}</p>
        )}
      </CardContent>
    </Card>
  );
}
