'use client';

import { ShopSheetTrigger } from '@/components/shop-sheet-context';
import { ThemeToggle } from '@/components/theme-toggle';
import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  ExternalLink,
  LayoutGrid,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  User,
} from 'lucide-react';
import { useAuth, useCart } from '@/components/providers';
import { STORES_APP_URL } from '@/lib/api';
import type { Category } from '@/lib/types';
import { CategoryModal } from '@/components/category-select';
import { loadCategories, rootCategoryId } from '@/lib/categories';

const MOBILE_DOCK = [
  { href: '/', label: 'Início', icon: LayoutGrid },
  { href: '/lojas', label: 'Lojas', icon: Store },
  { href: '/pedidos', label: 'Pedidos', icon: PackageCheck },
  { href: '/carrinho', label: 'Carrinho', icon: ShoppingBag, badge: true },
  { href: '/conta', label: 'Conta', icon: User },
];

function isActivePath(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/' || pathname.startsWith('/produtos');
  return pathname === href || pathname.startsWith(`${href}/`);
}

function CategoryNavigation({ categories }: { categories: Category[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const [pendingCategory, setPendingCategory] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const selected = pathname === '/' ? rootCategoryId(searchParams.get('categoria') || '', categories) : null;
  return (
    <>
        {categories.length > 0 && (
          <div className="border-t border-border-subtle/70 bg-surface">
            <div className="no-scrollbar mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setPendingCategory('')}
                aria-current={!selected ? 'page' : undefined}
                className={`shrink-0 rounded-md px-3 py-1 text-xs font-bold transition-colors ${!selected ? 'bg-forest-600 text-white' : 'text-ink-secondary hover:bg-forest-50'}`}
              >
                Todas as categorias
              </button>
              {categories.filter((cat) => !cat.parentId).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  aria-haspopup="dialog"
                  aria-current={selected === cat.id ? 'page' : undefined}
                  onClick={() => setPendingCategory(cat.id)}
                  className={`shrink-0 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${selected === cat.id ? 'bg-forest-600 text-white' : 'text-ink-secondary hover:bg-canvas hover:text-ink'}`}
                >
                  {cat.name}
                </button>
              ))}
              <Link
                href="/lojas"
                className="ml-auto hidden shrink-0 rounded-md px-3 py-1 text-xs font-bold text-forest-700 hover:bg-forest-50 md:block"
              >
                Ver todas as lojas →
              </Link>
            </div>
          </div>
        )}
      {pendingCategory !== null && (
        <CategoryModal categories={categories} value={pendingCategory} allowEmpty confirmLabel="Ver produtos"
          onClose={() => setPendingCategory(null)}
          onChange={(id) => {
            const params = new URLSearchParams(pathname === '/' ? searchParams.toString() : '');
            if (id) params.set('categoria', id);
            else params.delete('categoria');
            router.push('/?' + params.toString() + '#catalogo');
          }}
        />
      )}
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const { itemCount } = useCart();

  const [headerSearch, setHeaderSearch] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);

  const isAuthPage = pathname === '/entrar' || pathname === '/registar';

  useEffect(() => {
    if (isAuthPage) return;
    let cancelled = false;
    (async () => {
      try {
        const items = await loadCategories();
        if (!cancelled) setCategories(items);
      } catch {
        // non-blocking
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAuthPage]);

  if (isAuthPage) {
    return <main className="min-h-screen">{children}</main>;
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = headerSearch.trim();
    router.push(q ? `/?search=${encodeURIComponent(q)}#catalogo` : '/#catalogo');
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top marketplace utility bar */}
      <div className="hidden bg-forest-950 text-[11.5px] font-medium text-forest-100/90 md:block">
        <div className="mx-auto flex h-8 max-w-7xl items-center justify-between px-6 lg:px-8">
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5 text-forest-400" />
              Entregas acompanhadas em todo o país
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-forest-400" />
              Lojas verificadas e compra segura
            </span>
          </div>
          <div className="flex items-center gap-4">
            <ShopSheetTrigger target="orders" className="transition-colors hover:text-white">
              Acompanhar pedido
            </ShopSheetTrigger>
            <a
              href={STORES_APP_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-forest-300 transition-colors hover:text-white"
            >
              Vender no marketplace
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Main sticky marketplace header */}
      <header className="sticky top-0 z-40 border-b border-border-subtle bg-surface/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[70px] max-w-7xl items-center justify-between gap-3 px-4 sm:gap-5 sm:px-6 lg:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-gradient-to-br from-forest-600 to-forest-900 text-white shadow-sm">
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={2.3} />
            </span>
            <div className="leading-none">
              <span className="block text-[17px] font-extrabold tracking-[-0.03em] text-ink">
                SURPREENDA
              </span>
              <span className="hidden text-[10px] font-bold uppercase tracking-[0.08em] text-forest-700 sm:block">
                Marketplace
              </span>
            </div>
          </Link>

          {/* Prominent centered e-commerce search bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden max-w-xl flex-1 items-center md:flex"
          >
            <div className="relative flex w-full items-center">
              <Search className="pointer-events-none absolute left-4 h-4 w-4 text-ink-muted" />
              <input
                type="search"
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder="Pesquisar produtos, marcas ou categorias..."
                className="h-11 w-full rounded-full border border-border-subtle bg-canvas pr-28 pl-11 text-sm text-ink outline-none transition-all placeholder:text-ink-muted focus:border-forest-500 focus:bg-surface focus:ring-3 focus:ring-forest-100"
              />
              <button
                type="submit"
                className="absolute right-1.5 h-8 rounded-full bg-forest-600 px-4 text-xs font-bold text-white transition-colors hover:bg-forest-700"
              >
                Buscar
              </button>
            </div>
          </form>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/lojas"
              className="hidden h-10 items-center gap-1.5 rounded-md px-3 text-xs font-semibold text-ink-secondary transition-colors hover:bg-forest-50 hover:text-forest-900 lg:inline-flex"
            >
              <Store className="h-4 w-4" />
              Lojas
            </Link>

            <ShopSheetTrigger target="orders"
              className="hidden h-10 items-center gap-1.5 rounded-md px-3 text-xs font-semibold text-ink-secondary transition-colors hover:bg-forest-50 hover:text-forest-900 lg:inline-flex"
            >
              <PackageCheck className="h-4 w-4" />
              Pedidos
            </ShopSheetTrigger>

            <ShopSheetTrigger target="cart"
              className="relative flex h-10 items-center gap-2 rounded-md border border-border-subtle bg-canvas px-3.5 text-sm font-bold text-ink transition-all hover:border-forest-300 hover:bg-forest-50"
              aria-label="Carrinho"
            >
              <ShoppingBag className="h-[18px] w-[18px] text-forest-800" />
              <span className="hidden text-xs sm:inline">Carrinho</span>
              {itemCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-forest-600 px-1.5 text-[11px] font-bold text-white shadow-xs">
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              )}
            </ShopSheetTrigger>

            <Link
              href={user ? '/conta' : '/entrar'}
              className={`hidden h-10 items-center gap-2 rounded-md px-4 text-xs font-bold transition-all md:flex ${
                user
                  ? 'border border-border-subtle bg-surface text-ink hover:border-forest-300'
                  : 'bg-ink text-white hover:bg-forest-800'
              }`}
            >
              <User className="h-4 w-4" />
              <span className="max-w-[110px] truncate">
                {user ? user.fullName.split(' ')[0] : 'Entrar'}
              </span>
            </Link>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} className="px-4 pb-3 md:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted" size={16} />
            <input
              type="search"
              aria-label="Pesquisar produtos"
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              placeholder="Pesquisar produtos..."
              className="h-10 w-full rounded-full border border-border-subtle bg-canvas pr-4 pl-10 text-sm text-ink"
            />
          </div>
        </form>
        <Suspense fallback={null}>
          <CategoryNavigation categories={categories} />
        </Suspense>
      </header>

      <main className={'mx-auto w-full max-w-7xl flex-1 px-4 pb-28 sm:px-6 md:pb-16 lg:px-8 ' + (pathname === '/' ? 'pt-0' : 'pt-5')}>
        {children}
      </main>

      {/* Elaborated multi-column marketplace footer */}
      <footer className="hidden border-t border-border-subtle bg-surface md:block">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 lg:grid-cols-12 lg:px-8">
          <div className="space-y-3 lg:col-span-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-gradient-to-br from-forest-600 to-forest-900 text-white">
                <ShoppingBag className="h-4 w-4" />
              </span>
              <span className="text-base font-extrabold tracking-[-0.03em] text-ink">
                SURPREENDA
              </span>
            </div>
            <p className="max-w-xs text-xs leading-relaxed text-ink-secondary">
              Marketplace online multi-categoria para comprar produtos selecionados de diversas
              lojas num só lugar, com acompanhamento de envio transparente.
            </p>
          </div>

          <div className="space-y-2.5 lg:col-span-2">
            <p className="text-xs font-bold uppercase tracking-wider text-ink">Comprar</p>
            <ul className="space-y-2 text-xs text-ink-secondary">
              <li>
                <Link href="/#catalogo" className="hover:text-forest-700">
                  Todo o catálogo
                </Link>
              </li>
              <li>
                <Link href="/lojas" className="hover:text-forest-700">
                  Lojas parceiras
                </Link>
              </li>
              <li>
                <ShopSheetTrigger target="cart" className="hover:text-forest-700">
                  O meu carrinho
                </ShopSheetTrigger>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 lg:col-span-3">
            <p className="text-xs font-bold uppercase tracking-wider text-ink">A minha conta</p>
            <ul className="space-y-2 text-xs text-ink-secondary">
              <li>
                <ShopSheetTrigger target="orders" className="hover:text-forest-700">
                  Histórico de pedidos
                </ShopSheetTrigger>
              </li>
              <li>
                <Link href="/conta" className="hover:text-forest-700">
                  Perfil e endereços
                </Link>
              </li>
              <li>
                <Link href="/entrar" className="hover:text-forest-700">
                  Iniciar sessão
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-3">
            <p className="text-xs font-bold uppercase tracking-wider text-ink">Para vendedores</p>
            <p className="text-xs leading-relaxed text-ink-secondary">
              Tem uma loja ou stock? Publique os seus produtos e alcance mais clientes.
            </p>
            <a
              href={STORES_APP_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-forest-600 px-4 text-xs font-bold text-white transition-colors hover:bg-forest-700"
            >
              Abrir Portal de Lojas
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
        <div className="border-t border-border-subtle/70 bg-canvas/70">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 text-[11px] text-ink-muted lg:px-8">
            <span>© {new Date().getFullYear()} SURPREENDA Marketplace. Todos os direitos reservados.</span>
            <span>Preços exibidos em AOA</span>
          </div>
        </div>
      </footer>

      {/* Mobile floating rounded bottom dock */}
      <nav
        aria-label="Navegação principal"
        className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-md md:hidden"
      >
        <div className="flex items-center justify-between rounded-full border border-border-subtle/80 bg-surface/95 px-2 py-2 shadow-[var(--shadow-dock)] backdrop-blur-xl">
          {MOBILE_DOCK.map((item) => {
            const active = isActivePath(pathname, item.href);
            const Icon = item.icon;
            const className = `relative flex h-11 flex-1 items-center justify-center rounded-md transition-all ${
              active ? 'bg-forest-600 text-white shadow-sm' : 'text-ink-secondary hover:text-ink'
            }`;
            const content = (
              <>
                <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.2 : 1.9} />
                {item.badge && itemCount > 0 && (
                  <span
                    className={`absolute top-1.5 right-3 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                      active ? 'bg-ink text-white' : 'bg-forest-600 text-white'
                    }`}
                  >
                    {itemCount > 9 ? '9+' : itemCount}
                  </span>
                )}
              </>
            );
            if (item.href === '/carrinho' || item.href === '/pedidos') {
              return <ShopSheetTrigger key={item.href} target={item.href === '/carrinho' ? 'cart' : 'orders'}
                aria-label={item.label} className={className}>{content}</ShopSheetTrigger>;
            }
            return <Link key={item.href} href={item.href} aria-label={item.label} className={className}>{content}</Link>;
          })}
        </div>
      </nav>
    </div>
  );
}
