'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useShopSheet } from '@/components/shop-sheet-context';
import {
  ArrowRight,
  Calendar,
  Gift,
  Loader2,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { MediaFrame } from '@/components/media-frame';
import { useAuth, useCart, useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import { formatMoney, getErrorMessage } from '@/lib/format';
import type {
  Cart,
  CartItem,
  Order,
  PaginatedResult,
  Recipient,
} from '@/lib/types';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function CartPage() {
  const { openOrders, closeSheet } = useShopSheet();
  const { user, ready } = useAuth();
  const { cart, setCart, refreshCart, loading: cartLoading } = useCart();
  const { notify } = useToast();

  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [selectedRecipientId, setSelectedRecipientId] = useState('');
  const [showNewRecipient, setShowNewRecipient] = useState(false);
  const [newRecipient, setNewRecipient] = useState({
    fullName: '',
    phone: '',
    addressLine: '',
    municipality: '',
    province: 'Luanda',
    deliveryNotes: '',
  });
  const [savingRecipient, setSavingRecipient] = useState(false);

  const [scheduledDeliveryDate, setScheduledDeliveryDate] = useState(getTodayIso());
  const [paymentMethodDescription, setPaymentMethodDescription] = useState(
    'Transferência Bancária / Multicaixa Express',
  );
  const [mutatingItemId, setMutatingItemId] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);

  const loadRecipients = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiRequest<PaginatedResult<Recipient>>('/recipients', {
        auth: true,
        query: { page: 1, limit: 50 },
      });
      const list = res.items ?? [];
      setRecipients(list);
      setSelectedRecipientId((prev) =>
        prev && list.some((r) => r.id === prev) ? prev : list[0]?.id || '',
      );
      if (list.length === 0) setShowNewRecipient(true);
    } catch {
      // handled when placing order
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      void refreshCart();
      void loadRecipients();
    }
  }, [user, refreshCart, loadRecipients]);

  const hasGiftItems = useMemo(
    () =>
      Boolean(
        cart?.items.some(
          (item) => item.itemType === 'READY_GIFT' || item.itemType === 'CUSTOM_GIFT',
        ),
      ),
    [cart],
  );

  const updateItemQuantity = async (item: CartItem, nextQty: number) => {
    if (nextQty < 1) return;
    setMutatingItemId(item.id);
    try {
      const updated = await apiRequest<Cart>(`/cart/items/${item.id}`, {
        method: 'PATCH',
        auth: true,
        body: { quantity: nextQty },
      });
      setCart(updated);
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao atualizar quantidade.'), 'error');
    } finally {
      setMutatingItemId(null);
    }
  };

  const removeItem = async (itemId: string) => {
    setMutatingItemId(itemId);
    try {
      const updated = await apiRequest<Cart>(`/cart/items/${itemId}`, {
        method: 'DELETE',
        auth: true,
      });
      setCart(updated);
      notify('Item removido do carrinho.');
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao remover item.'), 'error');
    } finally {
      setMutatingItemId(null);
    }
  };

  const handleClearCart = async () => {
    setClearing(true);
    try {
      const updated = await apiRequest<Cart>('/cart', {
        method: 'DELETE',
        auth: true,
      });
      setCart(updated);
      notify('Carrinho esvaziado.');
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao limpar o carrinho.'), 'error');
    } finally {
      setClearing(false);
    }
  };

  const handleCreateRecipient = async (event: React.FormEvent) => {
    event.preventDefault();
    setSavingRecipient(true);
    try {
      const created = await apiRequest<Recipient>('/recipients', {
        method: 'POST',
        auth: true,
        body: {
          fullName: newRecipient.fullName.trim(),
          phone: newRecipient.phone.trim(),
          addressLine: newRecipient.addressLine.trim(),
          municipality: newRecipient.municipality.trim(),
          province: newRecipient.province.trim(),
          deliveryNotes: newRecipient.deliveryNotes.trim() || undefined,
        },
      });
      setRecipients((prev) => [created, ...prev]);
      setSelectedRecipientId(created.id);
      setShowNewRecipient(false);
      setNewRecipient({
        fullName: '',
        phone: '',
        addressLine: '',
        municipality: '',
        province: 'Luanda',
        deliveryNotes: '',
      });
      notify('Destinatário guardado!');
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao guardar destinatário.'), 'error');
    } finally {
      setSavingRecipient(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedRecipientId) {
      notify('Selecione ou crie um destinatário para finalizar.', 'error');
      return;
    }

    setPlacingOrder(true);
    try {
      const order = await apiRequest<Order>('/orders', {
        method: 'POST',
        auth: true,
        body: {
          recipientId: selectedRecipientId,
          scheduledDeliveryDate: hasGiftItems ? scheduledDeliveryDate : undefined,
          paymentMethodDescription: paymentMethodDescription.trim() || undefined,
        },
      });
      setCart(null);
      void refreshCart();
      notify(`Pedido ${order.orderNumber} criado com sucesso!`);
      openOrders(order.id);
    } catch (err) {
      notify(getErrorMessage(err, 'Não foi possível finalizar o pedido.'), 'error');
    } finally {
      setPlacingOrder(false);
    }
  };

  if (!ready) {
    return <div className="h-72 animate-pulse rounded-[22px] bg-surface-muted" />;
  }

  if (!user) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Entre na sua conta para ver o carrinho"
        description="O seu carrinho fica sincronizado com a sua conta em qualquer dispositivo."
        action={
          <Link
            onClick={closeSheet} href="/entrar?next=%2Fcarrinho"
            className="inline-flex items-center gap-2 rounded-md bg-ink px-6 py-2.5 text-sm font-bold text-white hover:bg-forest-900"
          >
            Entrar agora
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />
    );
  }

  if (cartLoading && !cart) {
    return <div className="h-80 animate-pulse rounded-[22px] bg-surface-muted" />;
  }

  const items = cart?.items ?? [];

  if (items.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="O seu carrinho está vazio"
        description="Explore o catálogo de produtos e adicione o que precisa."
        action={
          <div className="flex flex-wrap justify-center gap-2.5">
            <Link
              onClick={closeSheet} href="/"
              className="rounded-md bg-forest-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-forest-700"
            >
              Explorar catálogo
            </Link>
            <Link
              onClick={closeSheet} href="/lojas"
              className="rounded-md border border-forest-200 bg-forest-50 px-5 py-2.5 text-sm font-semibold text-forest-900 hover:bg-forest-100"
            >
              Ver lojas
            </Link>
          </div>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">
            Carrinho
          </h1>
          <p className="text-sm text-ink-secondary">
            {items.length} {items.length === 1 ? 'item adicionado' : 'itens adicionados'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleClearCart}
          disabled={clearing}
          className="text-xs font-semibold text-ink-secondary underline-offset-4 hover:text-rose-600 hover:underline disabled:opacity-50"
        >
          {clearing ? 'A limpar…' : 'Esvaziar carrinho'}
        </button>
      </div>

      <div className="grid items-start gap-6">
        {/* Cart items */}
        <div className="space-y-3.5">
          {items.map((item) => {
            const busy = mutatingItemId === item.id;
            const title =
              item.itemType === 'PRODUCT'
                ? item.product?.name || 'Produto'
                : item.itemType === 'READY_GIFT'
                  ? item.readyGift?.name || 'Presente pronto'
                  : item.customGift?.name || 'Presente personalizado';
            const imgUrl =
              item.itemType === 'PRODUCT'
                ? item.product?.imageUrl
                : item.itemType === 'READY_GIFT'
                  ? item.readyGift?.coverImageUrl
                  : null;

            return (
              <div
                key={item.id}
                className={`flex gap-3.5 rounded-[18px] border border-border-subtle bg-surface p-3 shadow-[var(--shadow-card)] transition-opacity sm:gap-4 ${
                  busy ? 'opacity-65' : ''
                }`}
              >
                <div className="w-24 shrink-0 sm:w-28">
                  {imgUrl ? (
                    <MediaFrame
                      src={imgUrl}
                      alt={title}
                      aspectClassName="aspect-square"
                      className="rounded-[13px]"
                    />
                  ) : (
                    <div className="flex aspect-square items-center justify-center rounded-[13px] bg-forest-50 text-forest-800">
                      <Gift className="h-7 w-7" />
                    </div>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block rounded-full bg-forest-50 px-2 py-0.5 text-[10px] font-bold text-forest-800">
                        {item.itemType === 'PRODUCT'
                          ? 'Produto'
                          : item.itemType === 'READY_GIFT'
                            ? 'Presente pronto'
                            : 'Personalizado'}
                      </span>
                      <h2 className="mt-1 truncate text-sm font-bold text-ink sm:text-[15px]">
                        {title}
                      </h2>
                      {!item.isAvailable && (
                        <p className="mt-0.5 text-xs font-semibold text-rose-600">
                          Item indisponível — remova para finalizar.
                        </p>
                      )}
                      {item.customGift && item.customGift.items.length > 0 && (
                        <p className="mt-0.5 line-clamp-2 text-xs text-ink-secondary">
                          Inclui:{' '}
                          {item.customGift.items
                            .map((sub) => `${sub.quantity}× ${sub.productName}`)
                            .join(', ')}
                        </p>
                      )}
                      {item.customMessage && (
                        <p className="mt-1 line-clamp-1 text-xs italic text-ink-secondary">
                          “{item.customMessage}”
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void removeItem(item.id)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Remover ${title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 rounded-full border border-border-subtle bg-canvas p-0.5">
                      <button
                        type="button"
                        disabled={busy || item.quantity <= 1}
                        onClick={() => void updateItemQuantity(item, item.quantity - 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-surface text-ink shadow-xs disabled:opacity-40"
                        aria-label="Diminuir"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-6 text-center text-xs font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void updateItemQuantity(item, item.quantity + 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-surface text-ink shadow-xs"
                        aria-label="Aumentar"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <span className="text-sm font-extrabold text-ink sm:text-[15px]">
                      {formatMoney(item.lineTotalAmount, item.currency)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Checkout sheet */}
        <div className="space-y-5 rounded-[22px] border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-forest-800" />
                <h2 className="text-base font-bold text-ink">Destinatário</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowNewRecipient((prev) => !prev)}
                className="text-xs font-semibold text-forest-800 hover:underline"
              >
                {showNewRecipient ? 'Cancelar' : '+ Novo destinatário'}
              </button>
            </div>

            {recipients.length > 0 && !showNewRecipient && (
              <div className="space-y-2">
                {recipients.map((rec) => {
                  const active = selectedRecipientId === rec.id;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => setSelectedRecipientId(rec.id)}
                      className={`w-full rounded-[14px] border p-3 text-left transition-all ${
                        active
                          ? 'border-forest-800 bg-forest-50/70 ring-1 ring-forest-200'
                          : 'border-border-subtle bg-canvas/60 hover:border-forest-200'
                      }`}
                    >
                      <p className="text-sm font-bold text-ink">{rec.fullName}</p>
                      <p className="text-xs text-ink-secondary">
                        {rec.addressLine}, {rec.municipality} — {rec.province}
                      </p>
                      <p className="text-xs text-ink-muted">{rec.phone}</p>
                    </button>
                  );
                })}
              </div>
            )}

            {showNewRecipient && (
              <form
                onSubmit={handleCreateRecipient}
                className="space-y-2.5 rounded-[14px] border border-border-subtle bg-canvas p-3.5"
              >
                <input
                  required
                  value={newRecipient.fullName}
                  onChange={(e) => setNewRecipient((p) => ({ ...p, fullName: e.target.value }))}
                  placeholder="Nome completo"
                  className="h-10 w-full rounded-[10px] border border-border-subtle bg-surface px-3 text-sm outline-none focus:border-forest-500"
                />
                <input
                  required
                  value={newRecipient.phone}
                  onChange={(e) => setNewRecipient((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="Telefone (ex: +244 923 000 000)"
                  className="h-10 w-full rounded-[10px] border border-border-subtle bg-surface px-3 text-sm outline-none focus:border-forest-500"
                />
                <input
                  required
                  value={newRecipient.addressLine}
                  onChange={(e) => setNewRecipient((p) => ({ ...p, addressLine: e.target.value }))}
                  placeholder="Endereço (rua, prédio, apartamento)"
                  className="h-10 w-full rounded-[10px] border border-border-subtle bg-surface px-3 text-sm outline-none focus:border-forest-500"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    value={newRecipient.municipality}
                    onChange={(e) =>
                      setNewRecipient((p) => ({ ...p, municipality: e.target.value }))
                    }
                    placeholder="Município"
                    className="h-10 w-full rounded-[10px] border border-border-subtle bg-surface px-3 text-sm outline-none focus:border-forest-500"
                  />
                  <input
                    required
                    value={newRecipient.province}
                    onChange={(e) => setNewRecipient((p) => ({ ...p, province: e.target.value }))}
                    placeholder="Província"
                    className="h-10 w-full rounded-[10px] border border-border-subtle bg-surface px-3 text-sm outline-none focus:border-forest-500"
                  />
                </div>
                <input
                  value={newRecipient.deliveryNotes}
                  onChange={(e) =>
                    setNewRecipient((p) => ({ ...p, deliveryNotes: e.target.value }))
                  }
                  placeholder="Notas de entrega (opcional)"
                  className="h-10 w-full rounded-[10px] border border-border-subtle bg-surface px-3 text-sm outline-none focus:border-forest-500"
                />
                <button
                  type="submit"
                  disabled={savingRecipient}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-forest-900 text-xs font-bold text-white hover:bg-forest-800 disabled:opacity-60"
                >
                  {savingRecipient && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Guardar destinatário
                </button>
              </form>
            )}
          </div>

          {hasGiftItems && (
            <label className="block space-y-1.5">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-secondary">
                <Calendar className="h-3.5 w-3.5" />
                Data agendada de entrega (presentes)
              </span>
              <input
                type="date"
                min={getTodayIso()}
                value={scheduledDeliveryDate}
                onChange={(e) => setScheduledDeliveryDate(e.target.value)}
                className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
              />
            </label>
          )}

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink-secondary">
              Método de pagamento previsto
            </span>
            <input
              type="text"
              value={paymentMethodDescription}
              onChange={(e) => setPaymentMethodDescription(e.target.value)}
              maxLength={200}
              className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
            />
          </label>

          <div className="h-px bg-border-subtle/80" />

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-ink-secondary">Total do pedido</span>
            <span className="text-2xl font-extrabold tracking-[-0.03em] text-ink">
              {formatMoney(cart?.totalAmount ?? 0, cart?.currency ?? 'AOA')}
            </span>
          </div>

          <button
            type="button"
            onClick={handlePlaceOrder}
            disabled={placingOrder || !selectedRecipientId}
            className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-bold text-white transition-all hover:bg-forest-900 disabled:opacity-50"
          >
            {placingOrder ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowRight className="h-4 w-4" />
            )}
            Finalizar pedido
          </button>
          <p className="text-center text-[11px] leading-relaxed text-ink-muted">
            O pagamento é validado manualmente pela equipa após a criação do pedido.
          </p>
        </div>
      </div>
    </div>
  );
}
