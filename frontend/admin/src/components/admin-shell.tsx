'use client';

import { ThemeToggle } from '@/components/theme-toggle';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Package,
  Shield,
  ShoppingCart,
  Store,
  Truck,
  Users,
} from 'lucide-react';
import { useAuth } from '@/components/providers';
import { STOREFRONT_URL, STORES_APP_URL } from '@/lib/api';

const NAV_ITEMS = [
  { href: '/', label: 'Visão geral', icon: LayoutDashboard },
  { href: '/produtos', label: 'Produtos', icon: Package },
  { href: '/categorias', label: 'Categorias', icon: FolderTree },
  { href: '/lojas', label: 'Lojas', icon: Store },
  { href: '/pedidos', label: 'Pedidos', icon: ShoppingCart },
  { href: '/expedicoes', label: 'Expedições', icon: Truck },
  { href: '/utilizadores', label: 'Equipa & Clientes', icon: Users },
];

function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { admin, ready, logout } = useAuth();

  if (pathname === '/entrar') {
    return <main className="min-h-screen">{children}</main>;
  }

  return (
    <div className="min-h-screen bg-canvas lg:flex">
      {/* Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-68 lg:shrink-0 lg:flex-col lg:border-r lg:border-border-subtle lg:bg-surface lg:p-5">
        <Link href="/" className="flex items-center gap-2.5 px-1">
          <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-gradient-to-br from-forest-600 to-forest-900 text-white shadow-sm">
            <Shield className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </span>
          <div className="leading-tight">
            <p className="text-[15px] font-extrabold tracking-[-0.03em] text-ink">SURPREENDA</p>
            <p className="text-[11px] font-bold text-forest-700">Administração</p>
          </div>
        </Link>

        <nav className="mt-7 flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-[13px] px-3.5 py-2.5 text-sm font-semibold transition-all ${
                  active
                    ? 'bg-forest-600 text-white shadow-sm'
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
            className="flex items-center justify-between rounded-[11px] border border-border-subtle bg-canvas px-3 py-2 text-xs font-semibold text-ink hover:border-forest-300"
          >
            Abrir Vitrine
            <ExternalLink className="h-3.5 w-3.5 text-ink-muted" />
          </a>
          <a
            href={STORES_APP_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-[11px] border border-border-subtle bg-canvas px-3 py-2 text-xs font-semibold text-ink hover:border-forest-300"
          >
            Portal de Lojas
            <ExternalLink className="h-3.5 w-3.5 text-ink-muted" />
          </a>
          {admin && (
            <button
              type="button"
              onClick={() => void logout()}
              className="flex w-full items-center gap-2.5 rounded-[11px] px-3 py-2 text-xs font-semibold text-ink-secondary hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-4 w-4" />
              Sair ({admin.fullName.split(' ')[0]})
            </button>
          )}
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border-subtle bg-surface/95 px-4 backdrop-blur-xl lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-forest-600 text-white">
              <Shield className="h-4 w-4" />
            </span>
            <span className="text-sm font-extrabold text-ink">Admin</span>
          </Link>
          <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
            <ThemeToggle />
            {NAV_ITEMS.slice(0, 5).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${
                  isActive(pathname, item.href)
                    ? 'bg-forest-600 text-white'
                    : 'text-ink-secondary hover:bg-canvas'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-16 sm:px-6 lg:px-8">
          {!ready ? (
            <div className="h-64 animate-pulse rounded-[22px] bg-surface-muted" />
          ) : !admin ? (
            <div className="mx-auto max-w-md rounded-[22px] border border-border-subtle bg-surface p-8 text-center shadow-[var(--shadow-card)]">
              <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[14px] bg-forest-50 text-forest-700">
                <Shield className="h-6 w-6" />
              </span>
              <h1 className="text-xl font-extrabold text-ink">Acesso administrativo</h1>
              <p className="mt-2 text-sm text-ink-secondary">
                Inicie sessão com uma conta de administrador para gerir catálogo, lojas, pedidos e
                equipa.
              </p>
              <Link
                href="/entrar"
                className="mt-6 inline-flex h-11 items-center rounded-full bg-forest-600 px-6 text-sm font-bold text-white hover:bg-forest-700"
              >
                Entrar no painel
              </Link>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
