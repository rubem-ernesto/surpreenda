'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { FolderTree, Loader2, Pencil, Plus, Search, X } from 'lucide-react';
import { useToast } from '@/components/providers';
import { CategorySelect } from '@/components/category-select';
import { apiRequest } from '@/lib/api';
import { formatDate, getErrorMessage } from '@/lib/format';
import type { Category, PaginatedResult } from '@/lib/types';

export default function AdminCategoriesPage() {
  const { notify } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'true' | 'false'>('all');

  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [newParentId, setNewParentId] = useState('');
  const [editParentId, setEditParentId] = useState('');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);

  const [editing, setEditing] = useState<Category | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editActive, setEditActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadParentOptions = useCallback(async () => {
    const items: Category[] = [];
    let page = 1;
    let pages = 1;
    do {
      const result = await apiRequest<PaginatedResult<Category>>('/admin/categories', {
        auth: true, query: { page, limit: 100 },
      });
      items.push(...(result.items ?? []));
      pages = result.totalPages ?? 1;
      page++;
    } while (page <= pages);
    setAllCategories(items);
  }, []);

  useEffect(() => {
    void loadParentOptions().catch((err) => notify(getErrorMessage(err, 'Erro ao carregar categorias pai.'), 'error'));
  }, [loadParentOptions, notify]);

  const categoryLabel = (category: Category) => {
    const names: string[] = [];
    const seen = new Set<string>();
    let current: Category | undefined = category;
    while (current && !seen.has(current.id)) {
      seen.add(current.id);
      names.unshift(current.name);
      current = allCategories.find((item) => item.id === current?.parentId);
    }
    return names.join(' / ');
  };

  const canBeParent = (category: Category, editingId?: string) => {
    const seen = new Set<string>();
    let current: Category | undefined = category;
    while (current) {
      if (current.id === editingId || seen.has(current.id)) return false;
      seen.add(current.id);
      current = allCategories.find((item) => item.id === current?.parentId);
    }
    return true;
  };

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<PaginatedResult<Category>>('/admin/categories', {
        auth: true,
        query: {
          page: 1,
          limit: 100,
          search: search.trim() || undefined,
          isActive: activeFilter === 'all' ? undefined : activeFilter === 'true',
        },
      });
      setCategories(res.items ?? []);
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao carregar categorias.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, activeFilter, notify]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadCategories(), 200);
    return () => window.clearTimeout(t);
  }, [loadCategories]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await apiRequest('/admin/categories', {
        method: 'POST',
        auth: true,
        body: { name: newName.trim(), description: newDesc.trim() || undefined, parentId: newParentId || null },
      });
      setNewName('');
      setNewDesc('');
      setNewParentId('');
      await loadParentOptions();
      notify('Categoria criada com sucesso!');
      await loadCategories();
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao criar categoria.'), 'error');
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setEditName(cat.name);
    setEditDesc(cat.description || '');
    setEditActive(cat.isActive);
    setEditParentId(cat.parentId || '');
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await apiRequest(`/admin/categories/${editing.id}`, {
        method: 'PATCH',
        auth: true,
        body: {
          name: editName.trim(),
          description: editDesc.trim() || undefined,
          isActive: editActive,
          parentId: editParentId || null,
        },
      });
      setEditing(null);
      await loadParentOptions();
      notify('Categoria atualizada!');
      await loadCategories();
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao atualizar categoria.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (cat: Category) => {
    try {
      await apiRequest(`/admin/categories/${cat.id}`, {
        method: 'PATCH',
        auth: true,
        body: { isActive: !cat.isActive },
      });
      notify(`Categoria "${cat.name}" ${!cat.isActive ? 'ativada' : 'desativada'}.`);
      await loadCategories();
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao alterar estado.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">
          Categorias
        </h1>
        <p className="text-sm text-ink-secondary">
          Crie, edite e controle a visibilidade das categorias do catálogo público.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* List */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2.5 rounded-[18px] border border-border-subtle bg-surface p-3.5 shadow-[var(--shadow-card)]">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Pesquisar categorias..."
                className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas pr-3 pl-9 text-sm outline-none focus:border-forest-500"
              />
            </div>
            <select
              value={activeFilter}
              onChange={(e) => setActiveFilter(e.target.value as 'all' | 'true' | 'false')}
              className="h-10 rounded-[11px] border border-border-subtle bg-canvas px-3 text-xs font-semibold outline-none focus:border-forest-500"
            >
              <option value="all">Todas</option>
              <option value="true">Ativas</option>
              <option value="false">Inativas</option>
            </select>
          </div>

          {loading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-20 animate-pulse rounded-[16px] bg-surface-muted" />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="rounded-[18px] border border-dashed border-border-subtle bg-surface p-10 text-center">
              <FolderTree className="mx-auto mb-3 h-8 w-8 text-forest-700/60" />
              <p className="text-sm font-semibold text-ink">Nenhuma categoria encontrada</p>
              <p className="text-xs text-ink-secondary">
                Use o formulário ao lado para criar a primeira categoria.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex flex-col gap-3 rounded-[16px] border border-border-subtle bg-surface p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-bold text-ink">{cat.name}</h2>
                      <span className="text-xs text-ink-secondary">
                        {cat.parentId ? categoryLabel(cat) : 'Categoria principal'}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${
                          cat.isActive
                            ? 'border-forest-200 bg-forest-100 text-forest-900'
                            : 'border-stone-200 bg-stone-100 text-stone-600'
                        }`}
                      >
                        {cat.isActive ? 'Ativa' : 'Inativa'}
                      </span>
                    </div>
                    <p className="truncate text-xs text-ink-secondary">
                      {cat.description || `Slug: ${cat.slug}`} · {formatDate(cat.createdAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleActive(cat)}
                      className="h-9 rounded-full border border-border-subtle bg-canvas px-3.5 text-xs font-semibold text-ink hover:border-forest-300"
                    >
                      {cat.isActive ? 'Desativar' : 'Ativar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      className="flex h-9 items-center gap-1.5 rounded-full bg-forest-50 px-3.5 text-xs font-bold text-forest-800 hover:bg-forest-100"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Create form */}
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-[20px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)] lg:sticky lg:top-6 lg:col-span-4"
        >
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-forest-700" />
            <h2 className="text-base font-bold text-ink">Nova categoria</h2>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink-secondary">Nome</span>
            <input
              required
              minLength={2}
              maxLength={100}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ex: Eletrónica, Casa, Moda..."
              className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
            />
          </label>

          <CategorySelect categories={allCategories} value={newParentId} onChange={setNewParentId}
            allowEmpty label="Categoria pai" emptyLabel="Sem categoria pai" />

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink-secondary">Descrição (opcional)</span>
            <textarea
              rows={3}
              maxLength={500}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Breve descrição da categoria..."
              className="w-full rounded-[11px] border border-border-subtle bg-canvas p-3 text-sm outline-none focus:border-forest-500"
            />
          </label>

          <button
            type="submit"
            disabled={creating}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-forest-600 text-sm font-bold text-white hover:bg-forest-700 disabled:opacity-60"
          >
            {creating && <Loader2 className="h-4 w-4 animate-spin" />}
            Criar categoria
          </button>
        </form>
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[22px] border border-border-subtle bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-ink">Editar categoria</h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-canvas"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="mt-4 space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary">Nome</span>
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
                />
              </label>

              <CategorySelect categories={allCategories.filter((category) => canBeParent(category, editing.id))}
                value={editParentId} onChange={setEditParentId} allowEmpty
                label="Categoria pai" emptyLabel="Sem categoria pai" />

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary">Descrição</span>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full rounded-[11px] border border-border-subtle bg-canvas p-3 text-sm outline-none focus:border-forest-500"
                />
              </label>

              <label className="flex items-center gap-2 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  checked={editActive}
                  onChange={(e) => setEditActive(e.target.checked)}
                  className="h-4 w-4 accent-forest-600"
                />
                Categoria ativa na vitrine
              </label>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="h-10 rounded-full px-4 text-xs font-semibold text-ink-secondary hover:bg-canvas"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex h-10 items-center gap-2 rounded-full bg-forest-600 px-5 text-xs font-bold text-white hover:bg-forest-700 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Guardar alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
