'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, Store } from 'lucide-react';
import { useAuth, useToast } from '@/components/providers';
import { getErrorMessage } from '@/lib/format';

export default function SellerLoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { notify } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email.trim(), password);
      notify('Bem-vindo ao Portal de Lojas!');
      router.push('/');
    } catch (err) {
      notify(getErrorMessage(err, 'Credenciais inválidas.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      <div className="hero-forest hidden flex-col justify-between p-12 text-white lg:col-span-5 lg:flex">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-white/15 backdrop-blur-md">
            <Store className="h-5 w-5" />
          </span>
          <div>
            <p className="text-base font-extrabold tracking-[-0.03em]">SURPREENDA</p>
            <p className="text-[11px] font-semibold text-forest-200">Portal de Lojas</p>
          </div>
        </div>

        <div className="space-y-4">
          <h1 className="text-4xl leading-[1.1] font-extrabold tracking-[-0.03em]">
            Gira a sua loja num só lugar.
          </h1>
          <p className="max-w-sm text-sm leading-relaxed text-forest-100/85">
            Publique produtos, configure prazos e custos de fornecimento, envie fotos e acompanhe as
            expedições dos seus clientes.
          </p>
        </div>

        <p className="text-xs text-forest-200/80">© {new Date().getFullYear()} SURPREENDA</p>
      </div>

      <div className="flex items-center justify-center px-4 py-12 lg:col-span-7">
        <div className="w-full max-w-md space-y-6 rounded-[24px] border border-border-subtle bg-surface p-7 shadow-[var(--shadow-card)] sm:p-9">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-ink">
              Entrar no Portal de Lojas
            </h2>
            <p className="text-sm text-ink-secondary">
              Use a sua conta SURPREENDA para gerir as suas lojas.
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
                placeholder="vendedor@exemplo.ao"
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
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-bold text-white hover:bg-forest-900 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Entrar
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
