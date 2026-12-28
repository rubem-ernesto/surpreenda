'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Archive,
  ArrowLeft,
  ArrowLeftRight,
  ImagePlus,
  Loader2,
  Package,
  RefreshCw,
  Save,
  Trash2,
  Truck,
} from 'lucide-react';
import { MediaFrame } from '@/components/media-frame';
import { useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import { getErrorMessage, UPLOAD_STATUS_META } from '@/lib/format';
import type {
  AdminStore,
  AuthorizeMediaUploadResponse,
  Category,
  MediaUpload,
  PaginatedResult,
  Product,
  ProductStatus,
  SupplierOffer,
} from '@/lib/types';

export default function AdminEditProductPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { notify } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [stores, setStores] = useState<AdminStore[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [uploads, setUploads] = useState<MediaUpload[]>([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    categoryId: '',
    name: '',
    description: '',
    priceDisplay: '',
    priceCurrency: 'AOA',
    status: 'AVAILABLE' as ProductStatus,
    isIndividuallySellable: true,
  });
  const [saving, setSaving] = useState(false);

  const [transferStoreId, setTransferStoreId] = useState('');
  const [transferring, setTransferring] = useState(false);

  const [offerForm, setOfferForm] = useState({
    supplierSku: '',
    costDisplay: '',
    currency: 'AOA',
    handlingDays: '2',
    shippingMinDays: '3',
    shippingMaxDays: '7',
  });
  const [savingOffer, setSavingOffer] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [altText, setAltText] = useState('');

  const loadUploads = useCallback(async () => {
    try {
      const res = await apiRequest<PaginatedResult<MediaUpload>>(
        `/products/${params.id}/uploads`,
        { auth: true, query: { page: 1, limit: 50 } },
      );
      setUploads(res.items ?? []);
    } catch {
      // silent
    }
  }, [params.id]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [prod, storeList, catRes] = await Promise.all([
        apiRequest<Product>(`/admin/products/${params.id}`, { auth: true }),
        apiRequest<AdminStore[]>('/admin/stores', { auth: true }),
        apiRequest<PaginatedResult<Category>>('/admin/categories', {
          auth: true,
          query: { page: 1, limit: 100 },
        }),
      ]);
      setProduct(prod);
      setStores(Array.isArray(storeList) ? storeList : []);
      setCategories(catRes.items ?? []);
      setTransferStoreId(prod.storeId);
      setForm({
        categoryId: prod.categoryId,
        name: prod.name,
        description: prod.description,
        priceDisplay: (prod.priceAmount / 100).toFixed(2),
        priceCurrency: prod.priceCurrency,
        status: prod.status,
        isIndividuallySellable: prod.isIndividuallySellable,
      });

      try {
        const offer = await apiRequest<SupplierOffer>(`/admin/products/${prod.id}/offer`, {
          auth: true,
        });
        setOfferForm({
          supplierSku: offer.supplierSku,
          costDisplay: (offer.costAmount / 100).toFixed(2),
          currency: offer.currency,
          handlingDays: String(offer.handlingDays),
          shippingMinDays: String(offer.shippingMinDays),
          shippingMaxDays: String(offer.shippingMaxDays),
        });
      } catch {
        setOfferForm((prev) => ({ ...prev, currency: prod.priceCurrency }));
      }

      await loadUploads();
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao carregar produto.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [params.id, loadUploads, notify]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    const parsedPrice = Number(form.priceDisplay.replace(',', '.'));
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      notify('Preço inválido.', 'error');
      return;
    }
    setSaving(true);
    try {
      const updated = await apiRequest<Product>(`/admin/products/${product.id}`, {
        method: 'PATCH',
        auth: true,
        body: {
          categoryId: form.categoryId,
          name: form.name.trim(),
          description: form.description.trim(),
          priceAmount: Math.round(parsedPrice * 100),
          priceCurrency: form.priceCurrency.toUpperCase(),
          status: form.status,
          isIndividuallySellable: form.isIndividuallySellable,
        },
      });
      setProduct(updated);
      notify('Produto atualizado!');
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao guardar produto.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTransfer = async () => {
    if (!product || !transferStoreId || transferStoreId === product.storeId) return;
    setTransferring(true);
    try {
      await apiRequest(`/admin/products/${product.id}/store`, {
        method: 'PATCH',
        auth: true,
        body: { storeId: transferStoreId },
      });
      notify('Produto transferido de loja. Reconfigure a oferta de fornecimento se necessário.');
      await loadAll();
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao transferir produto.'), 'error');
    } finally {
      setTransferring(false);
    }
  };

  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    const parsedCost = Number(offerForm.costDisplay.replace(',', '.'));
    if (!Number.isFinite(parsedCost) || parsedCost < 0) {
      notify('Custo inválido.', 'error');
      return;
    }
    setSavingOffer(true);
    try {
      await apiRequest(`/admin/stores/${product.storeId}/products/${product.id}/offer`, {
        method: 'POST',
        auth: true,
        body: {
          supplierSku: offerForm.supplierSku.trim(),
          costAmount: Math.round(parsedCost * 100),
          currency: offerForm.currency.toUpperCase(),
          handlingDays: Number(offerForm.handlingDays),
          shippingMinDays: Number(offerForm.shippingMinDays),
          shippingMaxDays: Number(offerForm.shippingMaxDays),
        },
      });
      notify('Oferta de fornecimento guardada!');
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao guardar oferta.'), 'error');
    } finally {
      setSavingOffer(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !product) return;
    setUploading(true);
    try {
      const auth = await apiRequest<AuthorizeMediaUploadResponse>('/uploads/authorize', {
        method: 'POST',
        auth: true,
        body: {
          purpose: 'PRODUCT_IMAGE',
          productId: product.id,
          fileName: file.name,
          contentType: file.type || 'image/jpeg',
          sizeBytes: file.size,
          altText: altText.trim() || product.name,
          sortOrder: product.images.length,
        },
      });
      const fd = new FormData();
      for (const [k, v] of Object.entries(auth.upload.fields)) fd.append(k, v);
      fd.append(auth.upload.fileFieldName, file);
      const res = await fetch(auth.upload.url, { method: auth.upload.method || 'POST', body: fd });
      if (!res.ok) throw new Error('Falha ao enviar ficheiro para o armazenamento.');
      setAltText('');
      notify('Imagem enviada! A confirmar processamento…');
      await loadUploads();
      await loadAll();
    } catch (err) {
      notify(getErrorMessage(err, 'Erro no upload.'), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteUpload = async (uploadId: string) => {
    try {
      await apiRequest(`/uploads/${uploadId}`, { method: 'DELETE', auth: true });
      notify('Imagem removida.');
      await loadAll();
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao remover imagem.'), 'error');
    }
  };

  const handleArchive = async () => {
    if (!product || !window.confirm(`Arquivar "${product.name}"?`)) return;
    try {
      await apiRequest(`/admin/products/${product.id}`, { method: 'DELETE', auth: true });
      notify('Produto arquivado.');
      router.push('/produtos');
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao arquivar.'), 'error');
    }
  };

  if (loading) return <div className="h-96 animate-pulse rounded-[22px] bg-surface-muted" />;
  if (!product) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/produtos"
          className="inline-flex h-10 items-center gap-2 rounded-full border border-border-subtle bg-surface px-4 text-sm font-semibold text-ink hover:border-forest-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Produtos
        </Link>
        {product.status !== 'ARCHIVED' && (
          <button
            type="button"
            onClick={() => void handleArchive()}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 text-xs font-bold text-rose-700 hover:bg-rose-100"
          >
            <Archive className="h-3.5 w-3.5" />
            Arquivar produto
          </button>
        )}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Edit Form */}
          <form
            onSubmit={handleSave}
            className="space-y-4 rounded-[22px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-forest-700" />
              <h1 className="text-lg font-extrabold text-ink">Editar produto</h1>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-xs font-semibold text-ink-secondary">Nome</span>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary">Categoria</span>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
                  className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary">Estado</span>
                <select
                  value={form.status}
                  onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as ProductStatus }))}
                  className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
                >
                  <option value="AVAILABLE">Disponível</option>
                  <option value="UNAVAILABLE">Indisponível</option>
                  <option value="ARCHIVED">Arquivado</option>
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary">Preço</span>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={form.priceDisplay}
                  onChange={(e) => setForm((p) => ({ ...p, priceDisplay: e.target.value }))}
                  className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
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
                  className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm uppercase outline-none focus:border-forest-500"
                />
              </label>
            </div>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Descrição</span>
              <textarea
                required
                rows={4}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full rounded-[11px] border border-border-subtle bg-canvas p-3 text-sm outline-none focus:border-forest-500"
              />
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-ink">
              <input
                type="checkbox"
                checked={form.isIndividuallySellable}
                onChange={(e) => setForm((p) => ({ ...p, isIndividuallySellable: e.target.checked }))}
                className="h-4 w-4 accent-forest-600"
              />
              Vendável diretamente na vitrine pública
            </label>
            <button
              type="submit"
              disabled={saving}
              className="flex h-11 items-center gap-2 rounded-full bg-forest-600 px-6 text-sm font-bold text-white hover:bg-forest-700 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Guardar alterações
            </button>
          </form>

          {/* Transfer store */}
          <div className="space-y-3 rounded-[20px] border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4 text-forest-700" />
              <h2 className="text-sm font-bold text-ink">Transferir loja do produto</h2>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <select
                value={transferStoreId}
                onChange={(e) => setTransferStoreId(e.target.value)}
                className="h-10 flex-1 rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
              >
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={transferring || transferStoreId === product.storeId}
                onClick={() => void handleTransfer()}
                className="h-10 rounded-full bg-ink px-5 text-xs font-bold text-white hover:bg-forest-800 disabled:opacity-40"
              >
                {transferring ? 'A transferir…' : 'Transferir'}
              </button>
            </div>
          </div>

          {/* Supplier offer */}
          <form
            onSubmit={handleSaveOffer}
            className="space-y-4 rounded-[22px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-forest-700" />
              <h2 className="text-base font-bold text-ink">Oferta de fornecimento e prazos</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-semibold text-ink-secondary">SKU do fornecedor</span>
                <input
                  required
                  value={offerForm.supplierSku}
                  onChange={(e) => setOfferForm((p) => ({ ...p, supplierSku: e.target.value }))}
                  className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-ink-secondary">Moeda</span>
                <input
                  required
                  minLength={3}
                  maxLength={3}
                  value={offerForm.currency}
                  onChange={(e) => setOfferForm((p) => ({ ...p, currency: e.target.value.toUpperCase() }))}
                  className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm uppercase outline-none focus:border-forest-500"
                />
              </label>
              <label className="block space-y-1 sm:col-span-3">
                <span className="text-xs font-semibold text-ink-secondary">Custo unitário</span>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  value={offerForm.costDisplay}
                  onChange={(e) => setOfferForm((p) => ({ ...p, costDisplay: e.target.value }))}
                  className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-ink-secondary">Preparação (d)</span>
                <input
                  required
                  type="number"
                  min="0"
                  value={offerForm.handlingDays}
                  onChange={(e) => setOfferForm((p) => ({ ...p, handlingDays: e.target.value }))}
                  className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-ink-secondary">Envio mín. (d)</span>
                <input
                  required
                  type="number"
                  min="0"
                  value={offerForm.shippingMinDays}
                  onChange={(e) => setOfferForm((p) => ({ ...p, shippingMinDays: e.target.value }))}
                  className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-ink-secondary">Envio máx. (d)</span>
                <input
                  required
                  type="number"
                  min="0"
                  value={offerForm.shippingMaxDays}
                  onChange={(e) => setOfferForm((p) => ({ ...p, shippingMaxDays: e.target.value }))}
                  className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none"
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={savingOffer}
              className="flex h-10 items-center gap-2 rounded-full bg-forest-600 px-5 text-xs font-bold text-white hover:bg-forest-700 disabled:opacity-60"
            >
              {savingOffer && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Guardar oferta
            </button>
          </form>
        </div>

        {/* Media upload panel */}
        <div className="space-y-4 rounded-[22px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)] lg:col-span-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ImagePlus className="h-4 w-4 text-forest-700" />
              <h2 className="text-base font-bold text-ink">Imagens</h2>
            </div>
            <button
              type="button"
              onClick={() => void loadAll()}
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-canvas"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
          <input
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Texto alternativo (opcional)"
            className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-xs outline-none focus:border-forest-500"
          />
          <label
            className={`flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-forest-300 bg-forest-50 text-xs font-bold text-forest-800 hover:bg-forest-100 ${
              uploading ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            {uploading ? 'A enviar…' : 'Carregar imagem'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              onChange={handleUpload}
              className="hidden"
            />
          </label>

          {product.images.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5">
              {[...product.images]
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((img) => (
                  <div key={img.id} className="rounded-[13px] border border-border-subtle p-1">
                    <MediaFrame src={img.url} alt={img.altText || product.name} />
                  </div>
                ))}
            </div>
          )}

          {uploads.length > 0 && (
            <div className="space-y-2">
              {uploads.map((u) => {
                const meta = UPLOAD_STATUS_META[u.status];
                return (
                  <div
                    key={u.id}
                    className="flex items-center justify-between gap-2 rounded-[11px] border border-border-subtle bg-canvas px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink">{u.fileName}</p>
                      <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.className}`}>
                        {meta.label}
                      </span>
                    </div>
                    {u.status !== 'DELETED' && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteUpload(u.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-full text-ink-muted hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
