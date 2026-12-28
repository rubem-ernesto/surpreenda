'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Plus, Shield, Users } from 'lucide-react';
import { useAuth, useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import { formatDate, getErrorMessage } from '@/lib/format';
import type { AdminRole, AdminSummary, PaginatedResult, UserSummary } from '@/lib/types';

export default function AdminUsersPage() {
  const { admin: currentAdmin } = useAuth();
  const { notify } = useToast();

  const [tab, setTab] = useState<'clientes' | 'admins'>('clientes');
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [admins, setAdmins] = useState<AdminSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AdminRole>('OPERATOR');
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, aRes] = await Promise.all([
        apiRequest<PaginatedResult<UserSummary>>('/users', { auth: true, query: { page: 1, limit: 50 } }),
        apiRequest<PaginatedResult<AdminSummary>>('/admins', { auth: true, query: { page: 1, limit: 50 } }),
      ]);
      setUsers(uRes.items ?? []);
      setAdmins(aRes.items ?? []);
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao carregar utilizadores.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const toggleUserStatus = async (u: UserSummary) => {
    const next = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await apiRequest(`/users/${u.id}/status`, {
        method: 'PATCH',
        auth: true,
        body: { status: next },
      });
      notify(`Conta ${next === 'ACTIVE' ? 'reativada' : 'suspensa'}.`);
      await loadData();
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao atualizar conta.'), 'error');
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await apiRequest('/admins', {
        method: 'POST',
        auth: true,
        body: { fullName: fullName.trim(), email: email.trim(), password, role },
      });
      setFullName('');
      setEmail('');
      setPassword('');
      notify('Novo administrador criado!');
      await loadData();
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao criar administrador.'), 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">
            Equipa & Clientes
          </h1>
          <p className="text-sm text-ink-secondary">
            Gira contas de clientes e administradores da plataforma.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-border-subtle bg-surface p-1">
          <button
            type="button"
            onClick={() => setTab('clientes')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${
              tab === 'clientes' ? 'bg-forest-600 text-white' : 'text-ink-secondary'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Clientes ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('admins')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${
              tab === 'admins' ? 'bg-forest-600 text-white' : 'text-ink-secondary'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            Admins ({admins.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-60 animate-pulse rounded-[20px] bg-surface-muted" />
      ) : tab === 'clientes' ? (
        <div className="space-y-2.5">
          {users.map((u) => (
            <div
              key={u.id}
              className="flex flex-col gap-3 rounded-[16px] border border-border-subtle bg-surface p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-ink">{u.fullName}</p>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${
                      u.status === 'ACTIVE'
                        ? 'border-forest-200 bg-forest-100 text-forest-900'
                        : 'border-rose-200 bg-rose-50 text-rose-700'
                    }`}
                  >
                    {u.status === 'ACTIVE' ? 'Ativo' : 'Suspenso'}
                  </span>
                </div>
                <p className="text-xs text-ink-secondary">
                  {u.email} {u.phone ? `· ${u.phone}` : ''} · {formatDate(u.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void toggleUserStatus(u)}
                className="h-9 shrink-0 rounded-full border border-border-subtle bg-canvas px-4 text-xs font-bold text-ink hover:border-forest-300"
              >
                {u.status === 'ACTIVE' ? 'Suspender' : 'Reativar'}
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-7">
            {admins.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 rounded-[16px] border border-border-subtle bg-surface p-4 shadow-[var(--shadow-card)]"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-ink">{a.fullName}</p>
                    <span className="rounded-full bg-forest-50 px-2 py-0.5 text-[10.5px] font-bold text-forest-800">
                      {a.role}
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary">{a.email}</p>
                </div>
                <span className="text-[11px] font-semibold text-ink-muted">
                  {a.status === 'ACTIVE' ? 'Ativo' : 'Suspenso'}
                </span>
              </div>
            ))}
          </div>

          {currentAdmin?.role === 'SUPER_ADMIN' && (
            <form
              onSubmit={handleCreateAdmin}
              className="space-y-3.5 rounded-[20px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)] lg:col-span-5"
            >
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-forest-700" />
                <h2 className="text-base font-bold text-ink">Adicionar administrador</h2>
              </div>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nome completo"
                className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none"
              />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="E-mail"
                className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none"
              />
              <input
                required
                minLength={10}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Palavra-passe (mín. 10)"
                className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as AdminRole)}
                className="h-10 w-full rounded-[11px] border border-border-subtle bg-canvas px-3 text-sm outline-none"
              >
                <option value="OPERATOR">Operador</option>
                <option value="SUPER_ADMIN">Super Admin</option>
              </select>
              <button
                type="submit"
                disabled={creating}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-forest-600 text-sm font-bold text-white hover:bg-forest-700 disabled:opacity-60"
              >
                {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                Criar administrador
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
