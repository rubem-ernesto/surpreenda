'use client';

import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

export function Sheet({ open, onOpenChange, title, children }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const element = dialog.current;
    const previousOverflow = document.body.style.overflow;
    element?.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      element?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) return null;
  return (
    <dialog ref={dialog} aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onOpenChange(false); }}
      onClick={(event) => { if (event.target === event.currentTarget) onOpenChange(false); }}
      className="shop-sheet fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-[640px] overflow-hidden border-0 border-l border-border-subtle bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/45">
      <div className="flex h-full flex-col">
        <header className="flex shrink-0 items-center justify-between border-b border-border-subtle px-5 py-4">
          <h2 id={titleId} className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={() => onOpenChange(false)} aria-label="Fechar painel"
            className="inline-flex size-9 items-center justify-center border border-border-subtle bg-canvas hover:bg-surface-muted">
            <X size={18} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
