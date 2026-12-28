'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronRight, FolderTree, X } from 'lucide-react';
import type { Category } from '@/lib/types';

type Props = {
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
  allowEmpty?: boolean;
  emptyLabel?: string;
  label?: string;
  confirmLabel?: string;
};

function getPath(id: string, categories: Category[]): Category[] {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const path: Category[] = [];
  const seen = new Set<string>();
  let current = byId.get(id);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    path.unshift(current);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return path;
}

export function CategoryModal({
  categories, value, onChange, onClose, allowEmpty = false,
  emptyLabel = 'Todas as categorias', confirmLabel = 'Confirmar categoria',
}: Props & { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [selected, setSelected] = useState(value);
  const [parentId, setParentId] = useState<string | null>(null);
  const selectedCategory = categories.find((category) => category.id === selected);
  const options = categories.filter((category) => (category.parentId ?? null) === parentId);
  const breadcrumbs = parentId ? getPath(parentId, categories) : [];

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      className="fixed inset-0 m-auto max-h-[85dvh] w-[min(92vw,640px)] overflow-y-auto rounded-md border border-border-subtle bg-surface p-0 text-ink shadow-xl backdrop:bg-black/45">
      <div className="space-y-4 p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="text-lg font-bold">Escolher categoria</h2>
          <button type="button" onClick={onClose} aria-label="Fechar" className="p-2 hover:bg-canvas"><X size={18} /></button>
        </div>
        <nav aria-label="Níveis de categoria" className="flex flex-wrap items-center gap-1 text-sm text-ink-secondary">
          <button type="button" className="px-2 py-1 hover:bg-canvas" onClick={() => setParentId(null)}>Principais</button>
          {breadcrumbs.map((category) => (
            <React.Fragment key={category.id}>
              <ChevronRight size={14} />
              <button type="button" className="px-2 py-1 hover:bg-canvas" onClick={() => setParentId(category.id)}>{category.name}</button>
            </React.Fragment>
          ))}
        </nav>
        <p className="text-xs font-semibold text-ink-secondary">{parentId ? 'Subcategorias' : 'Categorias principais'}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {options.map((category) => (
            <button key={category.id} type="button" aria-pressed={selected === category.id}
              onClick={() => setSelected(category.id)}
              className={'flex min-h-16 items-center gap-2 rounded-md border p-3 text-left text-sm font-semibold ' +
                (selected === category.id ? 'border-forest-600 bg-forest-50 text-forest-900' : 'border-border-subtle bg-canvas text-ink hover:border-forest-400')}>
              {selected === category.id ? <Check size={16} className="shrink-0" /> : <FolderTree size={16} className="shrink-0 text-forest-700" />}
              <span className="min-w-0 break-words">{category.name}</span>
            </button>
          ))}
        </div>
        {options.length === 0 && <p className="text-sm text-ink-secondary">Sem categorias neste nível.</p>}
        {selectedCategory && (
          <div className="space-y-2 border-t border-border-subtle pt-4">
            <p className="text-sm text-ink-secondary">Selecionada · <strong className="text-ink">{getPath(selected, categories).map((item) => item.name).join(' / ')}</strong></p>
            {categories.some((category) => category.parentId === selected) && (
              <button type="button" onClick={() => setParentId(selected)}
                className="inline-flex items-center gap-2 rounded-md border border-border-subtle px-3 py-2 text-sm font-semibold text-forest-800 hover:bg-forest-50">
                Ver subcategorias <ChevronRight size={16} />
              </button>
            )}
          </div>
        )}
        <div className="flex flex-wrap justify-end gap-2 border-t border-border-subtle pt-4">
          {allowEmpty && <button type="button" onClick={() => { onChange(''); onClose(); }}
            className="rounded-md border border-border-subtle px-4 py-2 text-sm font-semibold">{emptyLabel}</button>}
          <button type="button" disabled={!selectedCategory} onClick={() => { onChange(selected); onClose(); }}
            className="rounded-md bg-forest-600 px-4 py-2 text-sm font-bold text-white hover:bg-forest-700 disabled:opacity-50">
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}

export function CategorySelect({ categories, value, onChange, allowEmpty = false, emptyLabel, label = 'Categoria', confirmLabel }: Props) {
  const [open, setOpen] = useState(false);
  const path = getPath(value, categories);
  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-semibold text-ink-secondary">{label}</span>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-md border border-border-subtle bg-canvas px-3 text-left text-sm font-medium text-ink hover:border-forest-500">
        <span>{path.length ? path.map((item) => item.name).join(' / ') : allowEmpty ? emptyLabel || 'Todas as categorias' : 'Escolher categoria'}</span>
        <ChevronRight size={16} className="shrink-0" />
      </button>
      {open && <CategoryModal categories={categories} value={value} onChange={onChange}
        onClose={() => setOpen(false)} allowEmpty={allowEmpty} emptyLabel={emptyLabel} confirmLabel={confirmLabel} />}
    </div>
  );
}
