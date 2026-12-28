'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Store } from 'lucide-react';
import { useAuth, useToast } from '@/components/providers';
import { getErrorMessage } from '@/lib/format';

export default function SellerRegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const { notify } = useToast();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register({ fullName: fullName.trim(), email: email.trim(), password, phone });
      notify('Conta criada! Pode agora registar a sua loja.');
      router.push('/lojas');
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao criar conta.'), 'error');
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
            Comece a vender no SURPREENDA.
          </h1>
          <p className="max-w-sm text-sm leading-relaxed text-forest-100/85">
            Crie a sua conta de vendedor e submeta a sua primeira loja para aprovação da equipa.
          </p>
        </div>

        <p className="text-xs text-forest-200/80">© {new Date().getFullYear()} SURPREENDA</p>
      </div>

      <div className="flex items-center justify-center px-4 py-12 lg:col-span-7">
        <div className="w-full max-w-md space-y-6 rounded-[24px] border border-border-subtle bg-surface p-7 shadow-[var(--shadow-card)] sm:p-9">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-ink">Criar conta</h2>
            <p className="text-sm text-ink-secondary">
              Registe-se para criar e gerir a sua loja no marketplace.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Nome completo</span>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-forest-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">E-mail</span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-forest-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Telefone (opcional)</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-forest-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Palavra-passe</span>
              <input
                required
                type="password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-forest-500"
              />
            </label>

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-bold text-white hover:bg-forest-900 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Criar conta
            </button>
          </form>

          <p className="text-center text-sm text-ink-secondary">
            Já tem conta?{' '}
            <Link href="/entrar" className="font-bold text-forest-800 hover:underline">
              Entrar
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
