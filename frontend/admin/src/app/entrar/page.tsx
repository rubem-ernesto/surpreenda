'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, Shield } from 'lucide-react';
import { useAuth, useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import { getErrorMessage } from '@/lib/format';

export default function AdminLoginPage() {
  const router = useRouter();
  const { login, setupInitial } = useAuth();
  const { notify } = useToast();

  const [needsSetup, setNeedsSetup] = useState(false);
  const [checking, setChecking] = useState(true);
  const [setupCheckFailed, setSetupCheckFailed] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiRequest<{ requiresInitialSetup: boolean }>(
          '/admins/setup-status',
        );
        setNeedsSetup(res.requiresInitialSetup === true);
      } catch {
        setSetupCheckFailed(true);
      } finally {
        setChecking(false);
      }
    })();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (needsSetup) {
        await setupInitial({ fullName: fullName.trim(), email: email.trim(), password });
        notify('Super Admin inicial criado e autenticado!');
      } else {
        await login(email.trim(), password);
        notify('Sessão administrativa iniciada.');
      }
      router.push('/');
    } catch (err) {
      notify(getErrorMessage(err, 'Falha na autenticação.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      <div className="hero-forest hidden flex-col justify-between p-12 text-white lg:col-span-5 lg:flex">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-white/15 backdrop-blur-md">
            <Shield className="h-5 w-5" />
          </span>
          <div>
            <p className="text-base font-extrabold tracking-[-0.03em]">SURPREENDA</p>
            <p className="text-[11px] font-bold text-forest-200">Staff & Administração</p>
          </div>
        </div>

        <div className="space-y-4">
          <h1 className="text-4xl leading-[1.1] font-extrabold tracking-[-0.03em]">
            Controlo completo do marketplace.
          </h1>
          <p className="max-w-sm text-sm leading-relaxed text-forest-50/85">
            Gira categorias, produtos, imagens, lojas parceiras, pagamentos, expedições e equipa
            administrativa.
          </p>
        </div>

        <p className="text-xs text-forest-100/75">© {new Date().getFullYear()} SURPREENDA Staff</p>
      </div>

      <div className="flex items-center justify-center px-4 py-12 lg:col-span-7">
        <div className="w-full max-w-md space-y-6 rounded-[24px] border border-border-subtle bg-surface p-7 shadow-[var(--shadow-card)] sm:p-9">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-50 px-3 py-1 text-[11px] font-bold text-forest-800">
              <Shield className="h-3.5 w-3.5" />
              {needsSetup ? 'Configuração inicial única' : 'Acesso restrito'}
            </span>
            <h2 className="pt-1 text-2xl font-extrabold tracking-[-0.03em] text-ink">
              {needsSetup ? 'Criar primeiro Super Admin' : 'Entrar no Admin'}
            </h2>
            <p className="text-sm text-ink-secondary">
              {needsSetup
                ? 'Ainda não existe nenhum administrador registado na plataforma.'
                : 'Use as suas credenciais de administrador.'}
            </p>
          </div>

          {checking ? (
            <div className="h-44 animate-pulse rounded-[16px] bg-surface-muted" />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {setupCheckFailed && (
                <p className="rounded-[12px] border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
                  Não foi possível verificar a configuração inicial junto da API. Confirme se o
                  servidor está disponível e se o CORS permite este domínio.
                </p>
              )}
              {needsSetup && (
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-ink-secondary">Nome completo</span>
                  <input
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Super Admin"
                    className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-forest-500"
                  />
                </label>
              )}

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary">E-mail</span>
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@surpreenda.ao"
                  className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-forest-500"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary">Palavra-passe</span>
                <div className="relative">
                  <input
                    required
                    minLength={needsSetup ? 10 : 1}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={needsSetup ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={needsSetup ? 'Mínimo 10 caracteres' : '••••••••'}
                    className="h-11 w-full rounded-[12px] border border-border-subtle bg-canvas pr-11 pl-3.5 text-sm outline-none focus:border-forest-500"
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
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-forest-600 text-sm font-bold text-white transition-colors hover:bg-forest-700 disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {needsSetup ? 'Criar Super Admin e entrar' : 'Entrar no painel'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
