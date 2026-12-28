'use client';

import { useShopSheet } from '@/components/shop-sheet-context';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Check,
  Gift,
  Heart,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { MediaFrame } from '@/components/media-frame';
import { useAuth, useCart, useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import { formatMoney, getErrorMessage, getProductCoverUrl } from '@/lib/format';
import type { Cart, LetterTemplate, PaginatedResult, Product, ReadyGift } from '@/lib/types';

function PresentesContent() {
  const router = useRouter();
  const { openCart } = useShopSheet();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { setCart } = useCart();
  const { notify } = useToast();

  const initialTab = searchParams.get('tab') === 'montar' ? 'montar' : 'prontos';
  const preselectedProductId = searchParams.get('produto');

  const [tab, setTab] = useState<'prontos' | 'montar'>(initialTab);
  const [readyGifts, setReadyGifts] = useState<ReadyGift[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [templates, setTemplates] = useState<LetterTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  // Custom gift composer state
  const [giftName, setGiftName] = useState('');
  const [selectedItems, setSelectedItems] = useState<Record<string, number>>({});
  const [letterTemplateId, setLetterTemplateId] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [giftRes, prodRes, tplRes] = await Promise.all([
          apiRequest<PaginatedResult<ReadyGift>>('/ready-gifts', {
            query: { page: 1, limit: 24, sortBy: 'newest' },
          }),
          apiRequest<PaginatedResult<Product>>('/products', {
            query: { page: 1, limit: 50, sortBy: 'newest' },
          }),
          apiRequest<PaginatedResult<LetterTemplate>>('/letter-templates', {
            query: { page: 1, limit: 50 },
          }),
        ]);
        if (cancelled) return;
        setReadyGifts(giftRes.items ?? []);
        setProducts(prodRes.items ?? []);
        setTemplates(tplRes.items ?? []);
      } catch (err) {
        if (!cancelled) notify(getErrorMessage(err, 'Erro ao carregar presentes.'), 'error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [notify]);

  useEffect(() => {
    if (preselectedProductId) {
      setTab('montar');
      setSelectedItems((prev) => ({
        ...prev,
        [preselectedProductId]: prev[preselectedProductId] ?? 1,
      }));
    }
  }, [preselectedProductId]);

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const chosenEntries = useMemo(
    () =>
      Object.entries(selectedItems)
        .filter(([, qty]) => qty > 0)
        .map(([productId, quantity]) => ({ product: productMap.get(productId), productId, quantity }))
        .filter((entry): entry is { product: Product; productId: string; quantity: number } =>
          Boolean(entry.product),
        ),
    [selectedItems, productMap],
  );

  const customTotal = useMemo(
    () => chosenEntries.reduce((sum, entry) => sum + entry.product.priceAmount * entry.quantity, 0),
    [chosenEntries],
  );
  const customCurrency = chosenEntries[0]?.product.priceCurrency || 'AOA';

  const setItemQty = (productId: string, nextQty: number) => {
    setSelectedItems((prev) => {
      const next = { ...prev };
      if (nextQty <= 0) delete next[productId];
      else next[productId] = nextQty;
      return next;
    });
  };

  const handleSubmitCustomGift = async (event: React.FormEvent) => {
    event.preventDefault();
    if (chosenEntries.length === 0) {
      notify('Selecione pelo menos um produto para montar o presente.', 'error');
      return;
    }
    if (!user) {
      notify('Entre na sua conta para guardar o presente no carrinho.', 'error');
      router.push('/entrar?next=%2Fpresentes%3Ftab%3Dmontar');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await apiRequest<Cart>('/cart/items/custom-gift', {
        method: 'POST',
        auth: true,
        body: {
          name: giftName.trim() || undefined,
          items: chosenEntries.map((entry) => ({
            productId: entry.productId,
            quantity: entry.quantity,
          })),
          quantity: 1,
          letterTemplateId: letterTemplateId || null,
          customMessage: customMessage.trim() || null,
        },
      });
      setCart(updated);
      setGiftName('');
      setSelectedItems({});
      setLetterTemplateId('');
      setCustomMessage('');
      notify('Presente personalizado adicionado ao carrinho!');
      openCart();
    } catch (err) {
      notify(getErrorMessage(err, 'Não foi possível criar o presente personalizado.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-7">
      {/* Header banner */}
      <section className="hero-forest rounded-[22px] p-6 text-white shadow-[var(--shadow-hero)] sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-forest-100">
              <Sparkles className="h-3.5 w-3.5 text-forest-300" />
              Experiência de oferta
            </span>
            <h1 className="text-2xl font-extrabold tracking-[-0.03em] sm:text-4xl">Presentes</h1>
            <p className="max-w-xl text-sm text-forest-100/85">
              Escolha um presente pronto curado pela equipa ou monte a sua própria combinação com
              carta dedicada.
            </p>
          </div>

          <div className="inline-flex rounded-full bg-white/12 p-1 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setTab('prontos')}
              className={`rounded-full px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
                tab === 'prontos' ? 'bg-white text-ink shadow-sm' : 'text-white hover:bg-white/10'
              }`}
            >
              Presentes prontos
            </button>
            <button
              type="button"
              onClick={() => setTab('montar')}
              className={`rounded-full px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
                tab === 'montar' ? 'bg-white text-ink shadow-sm' : 'text-white hover:bg-white/10'
              }`}
            >
              Montar o meu
            </button>
          </div>
        </div>
      </section>

      {tab === 'prontos' ? (
        loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="animate-pulse rounded-[18px] bg-surface p-3">
                <div className="aspect-[4/3] rounded-[14px] bg-surface-muted" />
                <div className="mt-3 h-4 w-2/3 rounded-full bg-surface-muted" />
                <div className="mt-2 h-3 w-full rounded-full bg-surface-muted" />
              </div>
            ))}
          </div>
        ) : readyGifts.length === 0 ? (
          <EmptyState
            icon={Gift}
            title="Ainda sem presentes prontos publicados"
            description="Enquanto isso, pode montar o seu presente personalizado com os produtos do catálogo."
            action={
              <button
                type="button"
                onClick={() => setTab('montar')}
                className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-900"
              >
                Montar presente personalizado
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {readyGifts.map((gift) => (
              <Link
                key={gift.id}
                href={`/presentes/${gift.slug || gift.id}`}
                className="group flex flex-col rounded-[18px] border border-border-subtle bg-surface p-3 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-forest-200 hover:shadow-[var(--shadow-card-hover)]"
              >
                <MediaFrame
                  src={gift.coverImageUrl}
                  alt={gift.name}
                  aspectClassName="aspect-[4/3]"
                  badge={
                    <span className="inline-flex items-center gap-1 rounded-full bg-ink/85 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                      <Gift className="h-3 w-3" />
                      {gift.items.length} {gift.items.length === 1 ? 'item' : 'itens'}
                    </span>
                  }
                />
                <div className="flex flex-1 flex-col justify-between gap-3 px-1.5 pt-3.5 pb-1">
                  <div className="space-y-1">
                    <h2 className="text-base font-bold text-ink group-hover:text-forest-800">
                      {gift.name}
                    </h2>
                    <p className="line-clamp-2 text-sm text-ink-secondary">{gift.description}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-extrabold tracking-[-0.02em] text-ink">
                      {formatMoney(gift.priceAmount, gift.priceCurrency)}
                    </span>
                    <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-bold text-white group-hover:bg-forest-900">
                      Escolher
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )
      ) : (
        <form onSubmit={handleSubmitCustomGift} className="grid items-start gap-6 lg:grid-cols-12">
          {/* Product picker */}
          <div className="space-y-4 lg:col-span-8">
            <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)]">
              <h2 className="text-lg font-bold text-ink">1. Escolha os produtos da caixa</h2>
              <p className="mt-0.5 text-sm text-ink-secondary">
                Adicione um ou mais itens disponíveis. Todos os produtos devem usar a mesma moeda.
              </p>

              {products.length === 0 ? (
                <div className="mt-5">
                  <EmptyState
                    icon={ShoppingBag}
                    title="Sem produtos disponíveis"
                    description="Quando existirem produtos disponíveis no catálogo, poderá combiná-los aqui."
                  />
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-3">
                  {products.map((product) => {
                    const qty = selectedItems[product.id] ?? 0;
                    return (
                      <div
                        key={product.id}
                        className={`flex flex-col rounded-[16px] border p-2 transition-all ${
                          qty > 0
                            ? 'border-forest-600 bg-forest-50/40 ring-1 ring-forest-200'
                            : 'border-border-subtle bg-surface'
                        }`}
                      >
                        <MediaFrame
                          src={getProductCoverUrl(product.images)}
                          alt={product.name}
                          aspectClassName="aspect-square"
                          badge={
                            qty > 0 ? (
                              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-forest-900 text-xs font-bold text-white">
                                {qty}
                              </span>
                            ) : null
                          }
                        />
                        <div className="flex flex-1 flex-col justify-between gap-2 px-1 pt-2.5 pb-1">
                          <div>
                            <p className="line-clamp-2 text-xs font-semibold text-ink">
                              {product.name}
                            </p>
                            <p className="mt-0.5 text-xs font-extrabold text-forest-900">
                              {formatMoney(product.priceAmount, product.priceCurrency)}
                            </p>
                          </div>

                          {qty === 0 ? (
                            <button
                              type="button"
                              onClick={() => setItemQty(product.id, 1)}
                              className="flex h-8 w-full items-center justify-center gap-1 rounded-full bg-ink text-xs font-semibold text-white transition-colors hover:bg-forest-900"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Incluir
                            </button>
                          ) : (
                            <div className="flex items-center justify-between rounded-full border border-forest-200 bg-white p-0.5">
                              <button
                                type="button"
                                onClick={() => setItemQty(product.id, qty - 1)}
                                className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-forest-50"
                                aria-label="Remover um"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="text-xs font-bold">{qty}</span>
                              <button
                                type="button"
                                onClick={() => setItemQty(product.id, qty + 1)}
                                className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-forest-50"
                                aria-label="Adicionar um"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Summary & Dedication */}
          <div className="space-y-4 rounded-[20px] border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)] lg:sticky lg:top-24 lg:col-span-4">
            <div className="flex items-center gap-2">
              <Heart className="h-4 w-4 text-forest-700" />
              <h2 className="text-base font-bold text-ink">2. Personalizar & Resumo</h2>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">
                Nome do presente (opcional)
              </span>
              <input
                type="text"
                value={giftName}
                onChange={(e) => setGiftName(e.target.value)}
                placeholder="Ex: Surpresa da Mamã"
                maxLength={120}
                className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
              />
            </label>

            {templates.length > 0 && (
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary">
                  Modelo de carta (opcional)
                </span>
                <select
                  value={letterTemplateId}
                  onChange={(e) => setLetterTemplateId(e.target.value)}
                  className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
                >
                  <option value="">Sem modelo de carta</option>
                  {templates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.title} · {tpl.occasion}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">
                Dedicatória (opcional)
              </span>
              <textarea
                rows={3}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                maxLength={1000}
                placeholder="Escreva a sua mensagem para acompanhar o presente..."
                className="w-full rounded-[12px] border border-border-subtle bg-canvas p-3 text-sm outline-none focus:border-forest-500"
              />
            </label>

            <div className="h-px bg-border-subtle/80" />

            <div className="space-y-2">
              {chosenEntries.length === 0 ? (
                <p className="text-xs text-ink-muted">Nenhum produto selecionado ainda.</p>
              ) : (
                chosenEntries.map((entry) => (
                  <div
                    key={entry.productId}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="truncate text-ink-secondary">
                      {entry.quantity}× {entry.product.name}
                    </span>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-bold text-ink">
                        {formatMoney(entry.product.priceAmount * entry.quantity, entry.product.priceCurrency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setItemQty(entry.productId, 0)}
                        className="text-ink-muted hover:text-rose-600"
                        aria-label={`Remover ${entry.product.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-sm font-medium text-ink-secondary">Total estimado</span>
              <span className="text-xl font-extrabold tracking-[-0.02em] text-ink">
                {formatMoney(customTotal, customCurrency)}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting || chosenEntries.length === 0}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-bold text-white transition-all hover:bg-forest-900 disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              Adicionar presente ao carrinho
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function PresentesPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-[22px] bg-surface-muted" />
      }
    >
      <PresentesContent />
    </Suspense>
  );
}
