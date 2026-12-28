'use client';

import { useShopSheet } from '@/components/shop-sheet-context';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Gift, Loader2, Minus, Plus, ShoppingBag } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { MediaFrame } from '@/components/media-frame';
import { useAuth, useCart, useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import { formatMoney, getErrorMessage } from '@/lib/format';
import type { Cart, LetterTemplate, PaginatedResult, ReadyGift } from '@/lib/types';

export default function ReadyGiftDetailPage() {
  const params = useParams<{ idOrSlug: string }>();
  const router = useRouter();
  const { openCart } = useShopSheet();
  const { user } = useAuth();
  const { setCart } = useCart();
  const { notify } = useToast();

  const [gift, setGift] = useState<ReadyGift | null>(null);
  const [templates, setTemplates] = useState<LetterTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [quantity, setQuantity] = useState(1);
  const [letterTemplateId, setLetterTemplateId] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [giftRes, tplRes] = await Promise.all([
          apiRequest<ReadyGift>(`/ready-gifts/${params.idOrSlug}`),
          apiRequest<PaginatedResult<LetterTemplate>>('/letter-templates', {
            query: { page: 1, limit: 50 },
          }),
        ]);
        if (cancelled) return;
        setGift(giftRes);
        setTemplates(tplRes.items ?? []);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, 'Presente não encontrado.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.idOrSlug]);

  const handleAdd = async () => {
    if (!gift) return;
    if (!user) {
      notify('Entre na sua conta para adicionar ao carrinho.', 'error');
      router.push(`/entrar?next=${encodeURIComponent(`/presentes/${params.idOrSlug}`)}`);
      return;
    }

    setAdding(true);
    try {
      const updated = await apiRequest<Cart>('/cart/items/ready-gift', {
        method: 'POST',
        auth: true,
        body: {
          readyGiftId: gift.id,
          quantity,
          letterTemplateId: letterTemplateId || null,
          customMessage: customMessage.trim() || null,
        },
      });
      setCart(updated);
      notify(`"${gift.name}" adicionado ao carrinho!`);
      openCart();
    } catch (err) {
      notify(getErrorMessage(err, 'Não foi possível adicionar o presente.'), 'error');
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return <div className="h-96 animate-pulse rounded-[22px] bg-surface-muted" />;
  }

  if (error || !gift) {
    return (
      <EmptyState
        icon={Gift}
        title="Presente indisponível"
        description={error || 'Não encontramos este presente pronto.'}
        action={
          <Link
            href="/presentes"
            className="inline-flex items-center gap-2 rounded-md bg-ink px-5 py-2.5 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar aos presentes
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/presentes"
        className="inline-flex h-10 items-center gap-2 rounded-md border border-border-subtle bg-surface px-4 text-sm font-semibold text-ink shadow-[var(--shadow-card)] hover:border-forest-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar aos presentes
      </Link>

      <div className="grid items-start gap-8 lg:grid-cols-12">
        <div className="rounded-[22px] border border-border-subtle bg-surface p-3 shadow-[var(--shadow-card)] lg:col-span-6">
          <MediaFrame
            src={gift.coverImageUrl}
            alt={gift.name}
            aspectClassName="aspect-[4/4]"
            badge={
              <span className="inline-flex items-center gap-1 rounded-full bg-forest-900/90 px-3 py-1 text-xs font-semibold text-white">
                <Gift className="h-3.5 w-3.5" />
                Presente pronto
              </span>
            }
          />
        </div>

        <div className="space-y-5 rounded-[22px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)] lg:col-span-6 lg:p-7">
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">
              {gift.name}
            </h1>
            <p className="text-sm leading-relaxed text-ink-secondary">{gift.description}</p>
            <p className="text-xs font-semibold text-forest-800">
              Composto por {gift.items.length} {gift.items.length === 1 ? 'produto selecionado' : 'produtos selecionados'}.
            </p>
          </div>

          {templates.length > 0 && (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">
                Modelo de carta (opcional)
              </span>
              <select
                value={letterTemplateId}
                onChange={(e) => setLetterTemplateId(e.target.value)}
                className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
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
              Mensagem / Dedicatória (opcional)
            </span>
            <textarea
              rows={3}
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              maxLength={1000}
              placeholder="Parabéns pelo teu dia! Com muito carinho..."
              className="w-full rounded-[12px] border border-border-subtle bg-canvas p-3 text-sm outline-none focus:border-forest-500"
            />
          </label>

          <div className="flex items-center justify-between gap-4 pt-1">
            <div>
              <p className="text-xs font-medium text-ink-secondary">Total</p>
              <p className="text-2xl font-extrabold tracking-[-0.03em] text-ink">
                {formatMoney(gift.priceAmount * quantity, gift.priceCurrency)}
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-border-subtle bg-canvas p-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-surface shadow-xs hover:bg-forest-50"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-7 text-center text-sm font-bold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-surface shadow-xs hover:bg-forest-50"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={adding}
            className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-bold text-white transition-all hover:bg-forest-900 disabled:opacity-60"
          >
            {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingBag className="h-4 w-4" />}
            Adicionar presente ao carrinho
          </button>
        </div>
      </div>
    </div>
  );
}
