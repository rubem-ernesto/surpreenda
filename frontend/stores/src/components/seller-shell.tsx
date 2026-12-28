'use client';

import { ThemeToggle } from '@/components/theme-toggle';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Package,
  Store,
  Truck,
  User,
} from 'lucide-react';
import { useAuth } from '@/components/providers';
import { STOREFRONT_URL } from '@/lib/api';

const NAV_ITEMS = [
  { href: '/', label: 'Visão geral', icon: LayoutDashboard },
  { href: '/produtos', label: 'Produtos', icon: Package },
  { href: '/expedicoes', label: 'Expedições', icon: Truck },
  { href: '/lojas', label: 'Minhas lojas', icon: Store },
  { href: '/conta', label: 'Conta', icon: User },
];

function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SellerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, ready, stores, activeStore, setActiveStoreId, logout } = useAuth();

  const isAuthPage = pathname === '/entrar' || pathname === '/registar';
  if (isAuthPage) {
    return <main className="min-h-screen">{children}</main>;
  }

  return (
    <div className="min-h-screen bg-canvas lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-68 lg:shrink-0 lg:flex-col lg:border-r lg:border-border-subtle lg:bg-surface lg:p-5">
        <Link href="/" className="flex items-center gap-2.5 px-1">
          <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-forest-900 text-white shadow-sm">
            <Store className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </span>
          <div className="leading-tight">
            <p className="text-[15px] font-extrabold tracking-[-0.03em] text-ink">SURPREENDA</p>
            <p className="text-[11px] font-semibold text-forest-700">Portal de Lojas</p>
          </div>
        </Link>

        {stores.length > 0 && (
          <div className="mt-6 space-y-1.5">
            <label className="px-1 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Loja ativa
            </label>
            <select
              value={activeStore?.id ?? ''}
              onChange={(e) => setActiveStoreId(e.target.value)}
              className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm font-semibold text-ink outline-none focus:border-forest-500"
            >
              {stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name} {store.isActive ? '' : '(Inativa)'}
                </option>
              ))}
            </select>
            {activeStore && (
              <p className="px-1 text-[11px] font-medium text-ink-secondary">
                Estado:{' '}
                <span
                  className={
                    activeStore.isActive ? 'font-semibold text-forest-800' : 'font-semibold text-amber-700'
                  }
                >
                  {activeStore.isActive ? 'Ativa na vitrine' : 'Aguardando ativação'}
                </span>
              </p>
            )}
          </div>
        )}

        <nav className="mt-6 flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-[13px] px-3.5 py-2.5 text-sm font-semibold transition-all ${
                  active
                    ? 'bg-ink text-white shadow-sm'
                    : 'text-ink-secondary hover:bg-forest-50 hover:text-ink'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.2 : 1.9} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-border-subtle/80 pt-4">
          <ThemeToggle />
          <a
            href={STOREFRONT_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-[12px] border border-forest-200 bg-forest-50/80 px-3.5 py-2 text-xs font-bold text-forest-900 transition-colors hover:bg-forest-100"
          >
            Ver loja pública
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          {user && (
            <button
              type="button"
              onClick={() => void logout()}
              className="flex w-full items-center gap-2.5 rounded-[12px] px-3.5 py-2 text-xs font-semibold text-ink-secondary transition-colors hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-4 w-4" />
              Terminar sessão ({user.fullName.split(' ')[0]})
            </button>
          )}
        </div>
      </aside>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border-subtle bg-surface/90 px-4 backdrop-blur-xl lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-forest-900 text-white">
              <Store className="h-4 w-4" />
            </span>
            <span className="text-sm font-extrabold tracking-[-0.02em] text-ink">
              SURPREENDA Lojas
            </span>
          </Link>

          <div className="flex min-w-0 items-center gap-2">
            <ThemeToggle />
          {stores.length > 0 && (
            <select
              value={activeStore?.id ?? ''}
              onChange={(e) => setActiveStoreId(e.target.value)}
              className="h-9 max-w-[160px] rounded-full border border-border-subtle bg-canvas px-3 text-xs font-semibold text-ink outline-none"
            >
              {stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name}
                </option>
              ))}
            </select>
          )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pb-12">
          {!ready ? (
            <div className="h-64 animate-pulse rounded-[22px] bg-surface-muted" />
          ) : !user ? (
            <div className="mx-auto max-w-lg rounded-[22px] border border-border-subtle bg-surface p-8 text-center shadow-[var(--shadow-card)]">
              <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[14px] bg-forest-100 text-forest-900">
                <Store className="h-6 w-6" />
              </span>
              <h1 className="text-xl font-extrabold text-ink">Portal de Lojas SURPREENDA</h1>
              <p className="mt-2 text-sm text-ink-secondary">
                Entre com a sua conta para gerir lojas, catálogo de produtos, ofertas de
                fornecimento, imagens e expedições.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  href="/entrar"
                  className="rounded-full bg-ink px-6 py-2.5 text-sm font-bold text-white hover:bg-forest-900"
                >
                  Entrar
                </Link>
                <Link
                  href="/registar"
                  className="rounded-full border border-border-subtle bg-canvas px-6 py-2.5 text-sm font-semibold text-ink hover:border-forest-200"
                >
                  Criar conta
                </Link>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Mobile Floating Dock */}
      {user && (
        <nav
          aria-label="Navegação do vendedor"
          className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-md lg:hidden"
        >
          <div className="flex items-center justify-between rounded-full border border-border-subtle bg-surface/95 px-2 py-2 shadow-[var(--shadow-dock)] backdrop-blur-xl">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-label={item.label}
                  className={`flex h-11 flex-1 items-center justify-center rounded-full transition-all ${
                    active ? 'bg-ink text-white shadow-sm' : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.2 : 1.9} />
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
