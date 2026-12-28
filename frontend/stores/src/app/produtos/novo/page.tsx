'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { useAuth, useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import { getErrorMessage } from '@/lib/format';
import type { Category, PaginatedResult, Product, ProductStatus } from '@/lib/types';

export default function NewProductPage() {
  const router = useRouter();
  const { activeStore } = useAuth();
  const { notify } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState({
    categoryId: '',
    name: '',
    description: '',
    priceDisplay: '',
    priceCurrency: 'AOA',
    status: 'AVAILABLE' as ProductStatus,
    isIndividuallySellable: true,
    initialImageUrl: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiRequest<PaginatedResult<Category>>('/categories', {
          query: { page: 1, limit: 100 },
        });
        const list = res.items ?? [];
        setCategories(list);
        if (list[0]) {
          setForm((prev) => (prev.categoryId ? prev : { ...prev, categoryId: list[0].id }));
        }
      } catch {
        // silent
      }
    })();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStore) {
      notify('Selecione uma loja ativa primeiro.', 'error');
      return;
    }

    const parsedPrice = Number(form.priceDisplay.replace(',', '.'));
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      notify('Informe um preço válido maior que zero.', 'error');
      return;
    }

    setSaving(true);
    try {
      const created = await apiRequest<Product>(`/me/stores/${activeStore.id}/products`, {
        method: 'POST',
        auth: true,
        body: {
          categoryId: form.categoryId,
          name: form.name.trim(),
          description: form.description.trim(),
          priceAmount: Math.round(parsedPrice * 100),
          priceCurrency: form.priceCurrency.toUpperCase(),
          status: form.status,
          isIndividuallySellable: form.isIndividuallySellable,
          images: form.initialImageUrl.trim()
            ? [{ url: form.initialImageUrl.trim(), altText: form.name.trim(), sortOrder: 0 }]
            : undefined,
        },
      });
      notify('Produto criado! Agora configure a oferta de fornecimento e imagens.');
      router.push(`/produtos/${created.id}`);
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao criar produto.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        href="/produtos"
        className="inline-flex h-10 items-center gap-2 rounded-full border border-border-subtle bg-surface px-4 text-sm font-semibold text-ink shadow-[var(--shadow-card)] hover:border-forest-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar aos produtos
      </Link>

      <div className="max-w-2xl space-y-5 rounded-[22px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-ink">Novo produto</h1>
          <p className="text-sm text-ink-secondary">
            Preencha os dados base do produto para a loja{' '}
            <span className="font-semibold text-ink">{activeStore?.name || '—'}</span>.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-semibold text-ink-secondary">Nome do produto</span>
              <input
                required
                minLength={2}
                maxLength={150}
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Ex: Candeeiro LED de mesa"
                className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-forest-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Categoria</span>
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
                className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
              >
                {categories.length === 0 && <option value="">Sem categorias ativas</option>}
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Estado</span>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((p) => ({ ...p, status: e.target.value as ProductStatus }))
                }
                className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
              >
                <option value="AVAILABLE">Disponível</option>
                <option value="UNAVAILABLE">Indisponível</option>
                <option value="ARCHIVED">Arquivado</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Preço de venda</span>
              <input
                required
                type="number"
                step="0.01"
                min="0.01"
                value={form.priceDisplay}
                onChange={(e) => setForm((p) => ({ ...p, priceDisplay: e.target.value }))}
                placeholder="Ex: 1500.00"
                className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-forest-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Moeda (ISO 3)</span>
              <input
                required
                maxLength={3}
                minLength={3}
                value={form.priceCurrency}
                onChange={(e) => setForm((p) => ({ ...p, priceCurrency: e.target.value.toUpperCase() }))}
                className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3.5 text-sm uppercase outline-none focus:border-forest-500"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink-secondary">Descrição</span>
            <textarea
              required
              minLength={5}
              maxLength={2000}
              rows={4}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Descreva materiais, dimensões e diferenciais do produto..."
              className="w-full rounded-[12px] border border-border-subtle bg-canvas p-3.5 text-sm outline-none focus:border-forest-500"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink-secondary">
              URL de imagem inicial (opcional — pode fazer upload direto a seguir)
            </span>
            <input
              type="url"
              value={form.initialImageUrl}
              onChange={(e) => setForm((p) => ({ ...p, initialImageUrl: e.target.value }))}
              placeholder="https://..."
              className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-forest-500"
            />
          </label>

          <label className="flex items-center gap-2.5 rounded-[12px] bg-forest-50/70 p-3.5 text-sm font-medium text-forest-950">
            <input
              type="checkbox"
              checked={form.isIndividuallySellable}
              onChange={(e) =>
                setForm((p) => ({ ...p, isIndividuallySellable: e.target.checked }))
              }
              className="h-4 w-4 rounded accent-forest-900"
            />
            Permitir compra individual direta na vitrine pública
          </label>

          <button
            type="submit"
            disabled={saving || !activeStore || categories.length === 0}
            className="flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-7 text-sm font-bold text-white hover:bg-forest-900 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Criar produto
          </button>
        </form>
      </div>
    </div>
  );
}
