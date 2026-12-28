'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Store } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { apiRequest } from '@/lib/api';
import { getErrorMessage } from '@/lib/format';
import type { PublicStore } from '@/lib/types';

export default function LojasPage() {
  const [stores, setStores] = useState<PublicStore[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiRequest<PublicStore[]>('/stores', { query: { page: 1, limit: 100 } });
        if (!cancelled) setStores(Array.isArray(res) ? res : []);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, 'Não foi possível carregar as lojas.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">
          Lojas parceiras
        </h1>
        <p className="text-sm text-ink-secondary">
          Descubra as lojas ativas no marketplace SURPREENDA.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-28 animate-pulse rounded-[18px] bg-surface-muted" />
          ))}
        </div>
      ) : error ? (
        <EmptyState icon={Store} title="Erro ao carregar lojas" description={error} />
      ) : stores.length === 0 ? (
        <EmptyState
          icon={Store}
          title="Nenhuma loja ativa de momento"
          description="Volte em breve para conhecer novas lojas parceiras."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stores.map((store) => (
            <Link
              key={store.id}
              href={`/lojas/${store.id}`}
              className="group flex items-center justify-between gap-4 rounded-[18px] border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-forest-300 hover:shadow-[var(--shadow-card-hover)]"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-forest-100 text-forest-900 transition-colors group-hover:bg-forest-900 group-hover:text-white">
                  <Store className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-base font-bold text-ink">{store.name}</h2>
                  <p className="text-xs font-medium text-ink-secondary">Ver catálogo da loja</p>
                </div>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-canvas text-ink-secondary transition-all group-hover:bg-ink group-hover:text-white">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
