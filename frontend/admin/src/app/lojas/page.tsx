'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Plus, Store } from 'lucide-react';
import { useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import { formatDate, getErrorMessage } from '@/lib/format';
import type { AdminStore } from '@/lib/types';

export default function AdminStoresPage() {
  const { notify } = useToast();
  const [stores, setStores] = useState<AdminStore[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [ownerUserId, setOwnerUserId] = useState('');
  const [creating, setCreating] = useState(false);

  const loadStores = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<AdminStore[]>('/admin/stores', { auth: true });
      setStores(Array.isArray(res) ? res : []);
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao carregar lojas.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadStores();
  }, [loadStores]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await apiRequest('/admin/stores', {
        method: 'POST',
        auth: true,
        body: {
          name: name.trim(),
          contact: contact.trim() || undefined,
          ownerUserId: ownerUserId.trim() || undefined,
        },
      });
      setName('');
      setContact('');
      setOwnerUserId('');
      notify('Loja criada e ativada!');
      await loadStores();
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao criar loja.'), 'error');
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (store: AdminStore) => {
    try {
      await apiRequest(`/admin/stores/${store.id}`, {
        method: 'PATCH',
        auth: true,
        body: { isActive: !store.isActive },
      });
      notify(`Loja "${store.name}" ${!store.isActive ? 'ativada' : 'desativada'}.`);
      await loadStores();
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao atualizar loja.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">Lojas</h1>
        <p className="text-sm text-ink-secondary">
          Aprove, ative, desative ou crie novas lojas no marketplace.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          {loading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-22 animate-pulse rounded-[16px] bg-surface-muted" />
              ))}
            </div>
          ) : stores.length === 0 ? (
            <div className="rounded-[18px] border border-dashed border-border-subtle bg-surface p-10 text-center">
              <Store className="mx-auto mb-3 h-8 w-8 text-forest-700/60" />
              <p className="text-sm font-semibold text-ink">Nenhuma loja registada</p>
            </div>
          ) : (
            stores.map((store) => (
              <div
                key={store.id}
                className="flex flex-col gap-3 rounded-[16px] border border-border-subtle bg-surface p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-forest-50 text-forest-700">
                    <Store className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-bold text-ink">{store.name}</h2>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${
                          store.isActive
                            ? 'border-forest-200 bg-forest-100 text-forest-900'
                            : 'border-amber-200 bg-amber-50 text-amber-800'
                        }`}
                      >
                        {store.isActive ? 'Ativa' : 'Inativa'}
                      </span>
                    </div>
                    <p className="text-xs text-ink-secondary">
                      {store.contact || 'Sem contacto'} ·{' '}
                      {store._count?.offers ?? 0} ofertas · {formatDate(store.createdAt)}
                    </p>
                    {store.ownerUserId && (
                      <p className="font-mono text-[10.5px] text-ink-muted">
                        Owner: {store.ownerUserId}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void toggleActive(store)}
                  className={`h-9 shrink-0 rounded-full px-4 text-xs font-bold transition-colors ${
                    store.isActive
                      ? 'border border-border-subtle bg-canvas text-ink hover:bg-amber-50 hover:text-amber-800'
                      : 'bg-forest-600 text-white hover:bg-forest-700'
                  }`}
                >
                  {store.isActive ? 'Desativar' : 'Ativar loja'}
                </button>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-[20px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)] lg:col-span-4"
        >
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-forest-700" />
            <h2 className="text-base font-bold text-ink">Criar loja ativa</h2>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink-secondary">Nome</span>
            <input
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Casa & Tecnologia"
              className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink-secondary">Contacto (opcional)</span>
            <input
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="contacto@loja.ao"
              className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink-secondary">
              UUID do proprietário (opcional)
            </span>
            <input
              value={ownerUserId}
              onChange={(e) => setOwnerUserId(e.target.value)}
              placeholder="Deixe vazio para loja gerida"
              className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 font-mono text-xs outline-none focus:border-forest-500"
            />
          </label>

          <button
            type="submit"
            disabled={creating}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-forest-600 text-sm font-bold text-white hover:bg-forest-700 disabled:opacity-60"
          >
            {creating && <Loader2 className="h-4 w-4 animate-spin" />}
            Criar loja
          </button>
        </form>
      </div>
    </div>
  );
}
