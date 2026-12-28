'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  ImagePlus,
  Loader2,
  Package,
  RefreshCw,
  Save,
  Trash2,
  Truck,
} from 'lucide-react';
import { MediaFrame } from '@/components/media-frame';
import { useAuth, useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import { getErrorMessage, UPLOAD_STATUS_META } from '@/lib/format';
import type {
  AuthorizeMediaUploadResponse,
  Category,
  MediaUpload,
  PaginatedResult,
  Product,
  ProductStatus,
} from '@/lib/types';

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const { activeStore } = useAuth();
  const { notify } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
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
  const [savingProduct, setSavingProduct] = useState(false);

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
    if (!params.id) return;
    try {
      const res = await apiRequest<PaginatedResult<MediaUpload>>(
        `/products/${params.id}/uploads`,
        { auth: true, query: { page: 1, limit: 50 } },
      );
      setUploads(res.items ?? []);
    } catch {
      // silent if storage not configured
    }
  }, [params.id]);

  const loadData = useCallback(async () => {
    if (!activeStore) return;
    setLoading(true);
    try {
      const [prodList, catRes] = await Promise.all([
        apiRequest<Product[]>(`/me/stores/${activeStore.id}/products`, {
          auth: true,
          query: { page: 1, limit: 100 },
        }),
        apiRequest<PaginatedResult<Category>>('/categories', {
          query: { page: 1, limit: 100 },
        }),
      ]);
      const found = (Array.isArray(prodList) ? prodList : []).find((p) => p.id === params.id) ?? null;
      setCategories(catRes.items ?? []);
      setProduct(found);
      if (found) {
        setForm({
          categoryId: found.categoryId,
          name: found.name,
          description: found.description,
          priceDisplay: (found.priceAmount / 100).toFixed(2),
          priceCurrency: found.priceCurrency,
          status: found.status,
          isIndividuallySellable: found.isIndividuallySellable,
        });
        setOfferForm((prev) => ({ ...prev, currency: found.priceCurrency }));
      }
      await loadUploads();
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao carregar produto.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [activeStore, params.id, loadUploads, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStore || !product) return;

    const parsedPrice = Number(form.priceDisplay.replace(',', '.'));
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      notify('Preço inválido.', 'error');
      return;
    }

    setSavingProduct(true);
    try {
      const updated = await apiRequest<Product>(
        `/me/stores/${activeStore.id}/products/${product.id}`,
        {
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
        },
      );
      setProduct(updated);
      notify('Dados do produto atualizados!');
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao atualizar produto.'), 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStore || !product) return;

    const parsedCost = Number(offerForm.costDisplay.replace(',', '.'));
    if (!Number.isFinite(parsedCost) || parsedCost < 0) {
      notify('Custo de fornecimento inválido.', 'error');
      return;
    }

    setSavingOffer(true);
    try {
      await apiRequest(`/me/stores/${activeStore.id}/products/${product.id}/offer`, {
        method: 'PUT',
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

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !product) return;

    setUploading(true);
    try {
      // 1. Authorize agnostic upload with backend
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

      // 2. Send binary directly to storage provider using opaque fields
      const formData = new FormData();
      for (const [k, v] of Object.entries(auth.upload.fields)) {
        formData.append(k, v);
      }
      formData.append(auth.upload.fileFieldName, file);

      const uploadRes = await fetch(auth.upload.url, {
        method: auth.upload.method || 'POST',
        body: formData,
      });

      if (!uploadRes.ok) {
        throw new Error('Falha ao enviar o ficheiro para o armazenamento.');
      }

      setAltText('');
      notify('Imagem enviada! A aguardar confirmação de processamento…');

      // 3. Poll upload status briefly until READY/FAILED
      for (let attempt = 0; attempt < 6; attempt++) {
        await new Promise((resolve) => window.setTimeout(resolve, 1800));
        try {
          const check = await apiRequest<MediaUpload>(`/uploads/${auth.id}`, { auth: true });
          if (check.status === 'READY') {
            notify('Imagem confirmada e publicada no produto!');
            await loadData();
            return;
          }
          if (check.status === 'FAILED') {
            notify(check.failureReason || 'Processamento da imagem falhou.', 'error');
            break;
          }
        } catch {
          break;
        }
      }
      await loadUploads();
    } catch (err) {
      notify(getErrorMessage(err, 'Não foi possível enviar a imagem.'), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteUpload = async (uploadId: string) => {
    try {
      await apiRequest(`/uploads/${uploadId}`, { method: 'DELETE', auth: true });
      notify('Imagem removida.');
      await loadData();
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao remover imagem.'), 'error');
    }
  };

  if (loading) {
    return <div className="h-96 animate-pulse rounded-[22px] bg-surface-muted" />;
  }

  if (!activeStore || !product) {
    return (
      <div className="rounded-[20px] border border-dashed border-border-subtle bg-surface p-10 text-center">
        <p className="text-sm text-ink-secondary">
          Produto não encontrado na loja ativa.
        </p>
        <Link
          href="/produtos"
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/produtos"
          className="inline-flex h-10 items-center gap-2 rounded-full border border-border-subtle bg-surface px-4 text-sm font-semibold text-ink shadow-[var(--shadow-card)] hover:border-forest-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Produtos
        </Link>
        <span className="text-xs font-medium text-ink-secondary">ID: {product.id}</span>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left: Product form + Supplier Offer */}
        <div className="space-y-6 lg:col-span-7">
          <form
            onSubmit={handleSaveProduct}
            className="space-y-4 rounded-[22px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-forest-800" />
              <h1 className="text-lg font-extrabold tracking-[-0.02em] text-ink">
                Dados do produto
              </h1>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-xs font-semibold text-ink-secondary">Nome</span>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-forest-500"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary">Categoria</span>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
                  className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
                >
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
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Descrição</span>
              <textarea
                required
                rows={4}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full rounded-[12px] border border-border-subtle bg-canvas p-3.5 text-sm outline-none focus:border-forest-500"
              />
            </label>

            <label className="flex items-center gap-2.5 rounded-[12px] bg-forest-50/70 p-3 text-sm font-medium text-forest-950">
              <input
                type="checkbox"
                checked={form.isIndividuallySellable}
                onChange={(e) =>
                  setForm((p) => ({ ...p, isIndividuallySellable: e.target.checked }))
                }
                className="h-4 w-4 rounded accent-forest-900"
              />
              Vendável individualmente na vitrine
            </label>

            <button
              type="submit"
              disabled={savingProduct}
              className="flex h-11 items-center justify-center gap-2 rounded-full bg-ink px-6 text-sm font-bold text-white hover:bg-forest-900 disabled:opacity-60"
            >
              {savingProduct ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Guardar alterações
            </button>
          </form>

          {/* Supplier Offer */}
          <form
            onSubmit={handleSaveOffer}
            className="space-y-4 rounded-[22px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-forest-800" />
              <h2 className="text-base font-bold text-ink">Oferta de fornecimento e prazos</h2>
            </div>
            <p className="text-xs text-ink-secondary">
              Obrigatória antes de preparar expedições para pedidos pagos deste produto.
            </p>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-xs font-semibold text-ink-secondary">SKU do fornecedor</span>
                <input
                  required
                  value={offerForm.supplierSku}
                  onChange={(e) => setOfferForm((p) => ({ ...p, supplierSku: e.target.value }))}
                  placeholder="Ex: LED-001"
                  className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary">Moeda</span>
                <input
                  required
                  minLength={3}
                  maxLength={3}
                  value={offerForm.currency}
                  onChange={(e) =>
                    setOfferForm((p) => ({ ...p, currency: e.target.value.toUpperCase() }))
                  }
                  className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm uppercase outline-none focus:border-forest-500"
                />
              </label>

              <label className="block space-y-1.5 sm:col-span-3">
                <span className="text-xs font-semibold text-ink-secondary">
                  Custo unitário ({offerForm.currency})
                </span>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  value={offerForm.costDisplay}
                  onChange={(e) => setOfferForm((p) => ({ ...p, costDisplay: e.target.value }))}
                  placeholder="Ex: 900.00"
                  className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary">Preparação (dias)</span>
                <input
                  required
                  type="number"
                  min="0"
                  max="365"
                  value={offerForm.handlingDays}
                  onChange={(e) => setOfferForm((p) => ({ ...p, handlingDays: e.target.value }))}
                  className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary">Envio mín. (dias)</span>
                <input
                  required
                  type="number"
                  min="0"
                  max="365"
                  value={offerForm.shippingMinDays}
                  onChange={(e) =>
                    setOfferForm((p) => ({ ...p, shippingMinDays: e.target.value }))
                  }
                  className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary">Envio máx. (dias)</span>
                <input
                  required
                  type="number"
                  min="0"
                  max="365"
                  value={offerForm.shippingMaxDays}
                  onChange={(e) =>
                    setOfferForm((p) => ({ ...p, shippingMaxDays: e.target.value }))
                  }
                  className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={savingOffer}
              className="flex h-10 items-center justify-center gap-2 rounded-full bg-forest-900 px-5 text-xs font-bold text-white hover:bg-forest-800 disabled:opacity-60"
            >
              {savingOffer && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Guardar oferta de fornecimento
            </button>
          </form>
        </div>

        {/* Right: Media Gallery & Agnostic Upload */}
        <div className="space-y-5 rounded-[22px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)] lg:col-span-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ImagePlus className="h-4 w-4 text-forest-800" />
              <h2 className="text-base font-bold text-ink">Imagens do produto</h2>
            </div>
            <button
              type="button"
              onClick={() => void loadData()}
              className="flex h-8 w-8 items-center justify-center rounded-full text-ink-secondary hover:bg-canvas hover:text-ink"
              title="Atualizar lista de imagens"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>

          <p className="text-xs text-ink-secondary">
            As fotos são exibidas com o fundo original dentro de molduras arredondadas. Recomendado:
            JPG, PNG ou WebP bem iluminados.
          </p>

          <div className="space-y-2.5">
            <input
              type="text"
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              placeholder="Texto alternativo da próxima foto (opcional)"
              className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-xs outline-none focus:border-forest-500"
            />

            <label
              className={`flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-forest-300 bg-forest-50 text-xs font-bold text-forest-900 transition-colors hover:bg-forest-100 ${
                uploading ? 'pointer-events-none opacity-60' : ''
              }`}
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4" />
              )}
              {uploading ? 'A enviar imagem…' : 'Carregar nova imagem'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          {/* Current product images */}
          {product.images.length > 0 && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              {[...product.images]
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((img) => (
                  <div key={img.id} className="rounded-[14px] border border-border-subtle p-1.5">
                    <MediaFrame src={img.url} alt={img.altText || product.name} aspectClassName="aspect-square" />
                  </div>
                ))}
            </div>
          )}

          {/* Tracked Uploads from /products/:id/uploads */}
          {uploads.length > 0 && (
            <div className="space-y-2 pt-2">
              <p className="text-xs font-semibold text-ink-secondary">Histórico de uploads</p>
              <div className="space-y-2">
                {uploads.map((upload) => {
                  const meta = UPLOAD_STATUS_META[upload.status];
                  return (
                    <div
                      key={upload.id}
                      className="flex items-center justify-between gap-2 rounded-[12px] border border-border-subtle bg-canvas px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-ink">{upload.fileName}</p>
                        <span
                          className={`mt-0.5 inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.className}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      {upload.status !== 'DELETED' && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteUpload(upload.id)}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Remover ${upload.fileName}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
