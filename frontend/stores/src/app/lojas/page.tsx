'use client';

import React, { useState } from 'react';
import { Check, Loader2, Plus, Store } from 'lucide-react';
import { useAuth, useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import { formatDate, getErrorMessage } from '@/lib/format';
import type { MyStore } from '@/lib/types';

export default function MyStoresPage() {
  const { stores, activeStore, setActiveStoreId, refreshStores } = useAuth();
  const { notify } = useToast();

  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [creating, setCreating] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const created = await apiRequest<MyStore>('/me/stores', {
        method: 'POST',
        auth: true,
        body: {
          name: name.trim(),
          contact: contact.trim() || undefined,
        },
      });
      await refreshStores();
      setActiveStoreId(created.id);
      setName('');
      setContact('');
      notify('Loja criada! Ela ficará pública assim que for ativada pela administração.');
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao criar loja.'), 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">
          Minhas lojas
        </h1>
        <p className="text-sm text-ink-secondary">
          Selecione a loja ativa ou crie uma nova loja. Novas lojas nascem inativas até aprovação
          administrativa.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          {stores.length === 0 ? (
            <div className="rounded-[18px] border border-dashed border-border-subtle bg-surface p-8 text-center">
              <p className="text-sm font-medium text-ink-secondary">
                Ainda não tem lojas registadas. Use o formulário ao lado para criar a primeira.
              </p>
            </div>
          ) : (
            stores.map((store) => {
              const selected = activeStore?.id === store.id;
              return (
                <div
                  key={store.id}
                  className={`flex flex-col gap-3 rounded-[18px] border bg-surface p-5 shadow-[var(--shadow-card)] transition-all sm:flex-row sm:items-center sm:justify-between ${
                    selected ? 'border-forest-700 ring-1 ring-forest-200' : 'border-border-subtle'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] ${
                        selected ? 'bg-forest-900 text-white' : 'bg-forest-50 text-forest-900'
                      }`}
                    >
                      <Store className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-ink">{store.name}</h2>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            store.isActive
                              ? 'border-forest-200 bg-forest-100 text-forest-900'
                              : 'border-amber-200 bg-amber-50 text-amber-800'
                          }`}
                        >
                          {store.isActive ? 'Ativa' : 'Inativa'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-secondary">
                        {store.contact || 'Sem contacto registado'} · Criada em{' '}
                        {formatDate(store.createdAt)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveStoreId(store.id)}
                    className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-all ${
                      selected
                        ? 'bg-forest-900 text-white'
                        : 'border border-border-subtle bg-canvas text-ink hover:border-forest-300'
                    }`}
                  >
                    {selected && <Check className="h-3.5 w-3.5" />}
                    {selected ? 'Selecionada' : 'Gerir loja'}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-[20px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)] lg:col-span-5"
        >
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-forest-800" />
            <h2 className="text-base font-bold text-ink">Criar nova loja</h2>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink-secondary">Nome da loja</span>
            <input
              required
              minLength={2}
              maxLength={150}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Casa e Tecnologia"
              className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-forest-500"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink-secondary">
              Contacto (e-mail ou telefone, opcional)
            </span>
            <input
              maxLength={300}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="contacto@sualoja.ao"
              className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-forest-500"
            />
          </label>

          <button
            type="submit"
            disabled={creating}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-bold text-white hover:bg-forest-900 disabled:opacity-60"
          >
            {creating && <Loader2 className="h-4 w-4 animate-spin" />}
            Criar loja
          </button>
        </form>
      </div>
    </div>
  );
}
