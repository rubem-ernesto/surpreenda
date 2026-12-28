'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Loader2, ShoppingBag } from 'lucide-react';
import { useAuth, useToast } from '@/components/providers';
import { getErrorMessage } from '@/lib/format';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const { notify } = useToast();

  const nextUrl = searchParams.get('next') || '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email.trim(), password);
      notify('Sessão iniciada com sucesso!');
      router.push(nextUrl.startsWith('/') ? nextUrl : '/');
    } catch (err) {
      notify(getErrorMessage(err, 'Credenciais inválidas.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      <div className="hero-forest hidden flex-col justify-between p-12 text-white lg:col-span-5 lg:flex">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-white/15 backdrop-blur-md">
            <ShoppingBag className="h-5 w-5" />
          </span>
          <span className="text-lg font-extrabold tracking-[-0.03em]">SURPREENDA</span>
        </Link>

        <div className="space-y-4">
          <h1 className="text-4xl leading-[1.1] font-extrabold tracking-[-0.03em]">
            Tudo o que procura num só marketplace.
          </h1>
          <p className="max-w-sm text-sm leading-relaxed text-forest-100/85">
            Entre na sua conta para aceder ao carrinho sincronizado, gerir destinatários e
            acompanhar todas as entregas.
          </p>
        </div>

        <p className="text-xs text-forest-200/80">© {new Date().getFullYear()} SURPREENDA</p>
      </div>

      <div className="flex items-center justify-center px-4 py-12 lg:col-span-7">
        <div className="w-full max-w-md space-y-6 rounded-[24px] border border-border-subtle bg-surface p-7 shadow-[var(--shadow-card)] sm:p-9">
          <div className="space-y-1.5">
            <Link href="/" className="mb-4 inline-flex items-center gap-2 lg:hidden">
              <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-forest-900 text-white">
                <ShoppingBag className="h-4 w-4" />
              </span>
              <span className="text-base font-extrabold tracking-[-0.03em] text-ink">
                SURPREENDA
              </span>
            </Link>
            <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-ink">Entrar</h2>
            <p className="text-sm text-ink-secondary">
              Use o seu e-mail e palavra-passe para continuar.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">E-mail</span>
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@exemplo.ao"
                className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-100"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Palavra-passe</span>
              <div className="relative">
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas pr-11 pl-3.5 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted hover:text-ink"
                  aria-label="Mostrar ou ocultar palavra-passe"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-bold text-white transition-all hover:bg-forest-900 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Entrar na conta
            </button>
          </form>

          <p className="text-center text-sm text-ink-secondary">
            Ainda não tem conta?{' '}
            <Link href="/registar" className="font-bold text-forest-800 hover:underline">
              Criar conta
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function EntrarPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <LoginForm />
    </Suspense>
  );
}
