'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import { getErrorMessage } from '@/lib/format';
import type { AdminStore, Category, PaginatedResult, Product, ProductStatus } from '@/lib/types';

export default function AdminNewProductPage() {
  const router = useRouter();
  const { notify } = useToast();

  const [stores, setStores] = useState<AdminStore[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    storeId: '',
    categoryId: '',
    name: '',
    description: '',
    priceDisplay: '',
    priceCurrency: 'AOA',
    status: 'AVAILABLE' as ProductStatus,
    isIndividuallySellable: true,
    initialImageUrl: '',
  });

  useEffect(() => {
    (async () => {
      try {
        const [storeRes, catRes] = await Promise.all([
          apiRequest<AdminStore[]>('/admin/stores', { auth: true }),
          apiRequest<PaginatedResult<Category>>('/admin/categories', {
            auth: true,
            query: { page: 1, limit: 100 },
          }),
        ]);
        const sList = Array.isArray(storeRes) ? storeRes : [];
        const cList = catRes.items ?? [];
        setStores(sList);
        setCategories(cList);
        setForm((prev) => ({
          ...prev,
          storeId: prev.storeId || sList[0]?.id || '',
          categoryId: prev.categoryId || cList[0]?.id || '',
        }));
      } catch (err) {
        notify(getErrorMessage(err, 'Erro ao carregar lojas e categorias.'), 'error');
      }
    })();
  }, [notify]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = Number(form.priceDisplay.replace(',', '.'));
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      notify('Informe um preço válido maior que zero.', 'error');
      return;
    }

    setSaving(true);
    try {
      const created = await apiRequest<Product>('/admin/products', {
        method: 'POST',
        auth: true,
        body: {
          storeId: form.storeId,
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
      notify('Produto criado! Pode agora configurar imagens e oferta de fornecimento.');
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
        className="inline-flex h-10 items-center gap-2 rounded-full border border-border-subtle bg-surface px-4 text-sm font-semibold text-ink shadow-[var(--shadow-card)] hover:border-forest-300"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar aos produtos
      </Link>

      <div className="max-w-2xl space-y-5 rounded-[22px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-ink">Novo produto</h1>
          <p className="text-sm text-ink-secondary">
            Associe o produto a uma loja e categoria do catálogo.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Loja</span>
              <select
                required
                value={form.storeId}
                onChange={(e) => setForm((p) => ({ ...p, storeId: e.target.value }))}
                className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
              >
                {stores.length === 0 && <option value="">Crie uma loja primeiro</option>}
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.isActive ? '' : '(Inativa)'}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Categoria</span>
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
                className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
              >
                {categories.length === 0 && <option value="">Crie uma categoria primeiro</option>}
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.isActive ? '' : '(Inativa)'}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-semibold text-ink-secondary">Nome do produto</span>
              <input
                required
                minLength={2}
                maxLength={150}
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Ex: Auriculares Bluetooth Pro"
                className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-forest-500"
              />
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
                placeholder="Ex: 12500.00"
                className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-forest-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Moeda</span>
              <input
                required
                minLength={3}
                maxLength={3}
                value={form.priceCurrency}
                onChange={(e) =>
                  setForm((p) => ({ ...p, priceCurrency: e.target.value.toUpperCase() }))
                }
                className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3.5 text-sm uppercase outline-none focus:border-forest-500"
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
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
              placeholder="Detalhes técnicos, dimensões, garantia..."
              className="w-full rounded-[12px] border border-border-subtle bg-canvas p-3.5 text-sm outline-none focus:border-forest-500"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink-secondary">
              URL de imagem inicial (opcional — também pode fazer upload depois)
            </span>
            <input
              type="url"
              value={form.initialImageUrl}
              onChange={(e) => setForm((p) => ({ ...p, initialImageUrl: e.target.value }))}
              placeholder="https://..."
              className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-forest-500"
            />
          </label>

          <label className="flex items-center gap-2.5 rounded-[12px] bg-forest-50 p-3.5 text-sm font-medium text-forest-950">
            <input
              type="checkbox"
              checked={form.isIndividuallySellable}
              onChange={(e) =>
                setForm((p) => ({ ...p, isIndividuallySellable: e.target.checked }))
              }
              className="h-4 w-4 accent-forest-600"
            />
            Visível e comprável diretamente na vitrine pública
          </label>

          <button
            type="submit"
            disabled={saving || !form.storeId || !form.categoryId}
            className="flex h-12 items-center gap-2 rounded-full bg-forest-600 px-7 text-sm font-bold text-white hover:bg-forest-700 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Criar produto
          </button>
        </form>
      </div>
    </div>
  );
}
