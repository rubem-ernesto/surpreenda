'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ExternalLink,
  KeyRound,
  Loader2,
  LogOut,
  MapPin,
  Store,
  Trash2,
  User,
} from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { useAuth, useToast } from '@/components/providers';
import { apiRequest, STORES_APP_URL } from '@/lib/api';
import { getErrorMessage } from '@/lib/format';
import type { PaginatedResult, Recipient } from '@/lib/types';

export default function AccountPage() {
  const { user, ready, logout, refreshProfile } = useAuth();
  const { notify } = useToast();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [newRec, setNewRec] = useState({
    fullName: '',
    phone: '',
    addressLine: '',
    municipality: '',
    province: 'Luanda',
    deliveryNotes: '',
  });
  const [savingRec, setSavingRec] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhone(user.phone || '');
    }
  }, [user]);

  const loadRecipients = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiRequest<PaginatedResult<Recipient>>('/recipients', {
        auth: true,
        query: { page: 1, limit: 50 },
      });
      setRecipients(res.items ?? []);
    } catch {
      // silent
    }
  }, [user]);

  useEffect(() => {
    if (user) void loadRecipients();
  }, [user, loadRecipients]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiRequest('/users/me', {
        method: 'PATCH',
        auth: true,
        body: { fullName: fullName.trim(), phone: phone.trim() || undefined },
      });
      await refreshProfile();
      notify('Perfil atualizado.');
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao atualizar perfil.'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await apiRequest('/users/me/change-password', {
        method: 'POST',
        auth: true,
        body: { currentPassword, newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      notify('Palavra-passe alterada com sucesso.');
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao alterar palavra-passe.'), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleAddRecipient = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRec(true);
    try {
      const created = await apiRequest<Recipient>('/recipients', {
        method: 'POST',
        auth: true,
        body: {
          fullName: newRec.fullName.trim(),
          phone: newRec.phone.trim(),
          addressLine: newRec.addressLine.trim(),
          municipality: newRec.municipality.trim(),
          province: newRec.province.trim(),
          deliveryNotes: newRec.deliveryNotes.trim() || undefined,
        },
      });
      setRecipients((prev) => [created, ...prev]);
      setNewRec({
        fullName: '',
        phone: '',
        addressLine: '',
        municipality: '',
        province: 'Luanda',
        deliveryNotes: '',
      });
      notify('Destinatário guardado.');
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao adicionar destinatário.'), 'error');
    } finally {
      setSavingRec(false);
    }
  };

  const handleDeleteRecipient = async (id: string) => {
    try {
      await apiRequest(`/recipients/${id}`, { method: 'DELETE', auth: true });
      setRecipients((prev) => prev.filter((r) => r.id !== id));
      notify('Destinatário removido.');
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao remover destinatário.'), 'error');
    }
  };

  if (!ready) {
    return <div className="h-72 animate-pulse rounded-[22px] bg-surface-muted" />;
  }

  if (!user) {
    return (
      <EmptyState
        icon={User}
        title="Aceda à sua conta"
        description="Gira o seu perfil, endereços de destinatários e histórico de pedidos."
        action={
          <div className="flex flex-wrap justify-center gap-2.5">
            <Link
              href="/entrar?next=%2Fconta"
              className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-bold text-white"
            >
              Entrar
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/registar"
              className="rounded-full border border-border-subtle bg-surface px-6 py-2.5 text-sm font-semibold text-ink hover:border-forest-200"
            >
              Criar conta
            </Link>
          </div>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[22px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[16px] bg-forest-900 text-lg font-extrabold text-white">
            {user.fullName.charAt(0).toUpperCase()}
          </span>
          <div>
            <h1 className="text-xl font-extrabold tracking-[-0.02em] text-ink">
              {user.fullName}
            </h1>
            <p className="text-sm text-ink-secondary">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={STORES_APP_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-forest-200 bg-forest-50 px-4 text-xs font-bold text-forest-900 hover:bg-forest-100"
          >
            <Store className="h-3.5 w-3.5" />
            Portal de Lojas
            <ExternalLink className="h-3 w-3" />
          </a>

          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-border-subtle bg-canvas px-4 text-xs font-bold text-ink hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            Terminar sessão
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          {/* Profile */}
          <form
            onSubmit={handleSaveProfile}
            className="space-y-4 rounded-[20px] border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6"
          >
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-forest-800" />
              <h2 className="text-base font-bold text-ink">Dados pessoais</h2>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Nome completo</span>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Telefone</span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+244 923 000 000"
                className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
              />
            </label>

            <button
              type="submit"
              disabled={savingProfile}
              className="flex h-10 items-center justify-center gap-2 rounded-full bg-ink px-5 text-xs font-bold text-white hover:bg-forest-900 disabled:opacity-60"
            >
              {savingProfile && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Guardar alterações
            </button>
          </form>

          {/* Change Password */}
          <form
            onSubmit={handleChangePassword}
            className="space-y-4 rounded-[20px] border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-forest-800" />
              <h2 className="text-base font-bold text-ink">Segurança</h2>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Palavra-passe atual</span>
              <input
                required
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Nova palavra-passe</span>
              <input
                required
                type="password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
              />
            </label>

            <button
              type="submit"
              disabled={savingPassword}
              className="flex h-10 items-center justify-center gap-2 rounded-full border border-border-subtle bg-canvas px-5 text-xs font-bold text-ink hover:bg-forest-50 disabled:opacity-60"
            >
              {savingPassword && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Atualizar palavra-passe
            </button>
          </form>
        </div>

        {/* Recipients */}
        <div className="space-y-5 rounded-[20px] border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-7">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-forest-800" />
            <h2 className="text-base font-bold text-ink">Destinatários guardados</h2>
          </div>

          {recipients.length === 0 ? (
            <p className="text-sm text-ink-secondary">
              Ainda não tem destinatários guardados. Adicione um abaixo para agilizar as suas
              compras.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {recipients.map((rec) => (
                <div
                  key={rec.id}
                  className="flex flex-col justify-between gap-2 rounded-[14px] border border-border-subtle bg-canvas/70 p-4"
                >
                  <div className="space-y-0.5 text-xs text-ink-secondary">
                    <p className="text-sm font-bold text-ink">{rec.fullName}</p>
                    <p>{rec.addressLine}</p>
                    <p>
                      {rec.municipality}, {rec.province}
                    </p>
                    <p>{rec.phone}</p>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => void handleDeleteRecipient(rec.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remover
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="h-px bg-border-subtle/80" />

          <form onSubmit={handleAddRecipient} className="space-y-3">
            <h3 className="text-sm font-bold text-ink">Adicionar destinatário</h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                required
                value={newRec.fullName}
                onChange={(e) => setNewRec((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="Nome completo"
                className="h-10 rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
              />
              <input
                required
                value={newRec.phone}
                onChange={(e) => setNewRec((p) => ({ ...p, phone: e.target.value }))}
                placeholder="Telefone"
                className="h-10 rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
              />
              <input
                required
                value={newRec.addressLine}
                onChange={(e) => setNewRec((p) => ({ ...p, addressLine: e.target.value }))}
                placeholder="Endereço"
                className="h-10 rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500 sm:col-span-2"
              />
              <input
                required
                value={newRec.municipality}
                onChange={(e) => setNewRec((p) => ({ ...p, municipality: e.target.value }))}
                placeholder="Município"
                className="h-10 rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
              />
              <input
                required
                value={newRec.province}
                onChange={(e) => setNewRec((p) => ({ ...p, province: e.target.value }))}
                placeholder="Província"
                className="h-10 rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
              />
            </div>
            <button
              type="submit"
              disabled={savingRec}
              className="flex h-10 items-center justify-center gap-2 rounded-full bg-forest-900 px-5 text-xs font-bold text-white hover:bg-forest-800 disabled:opacity-60"
            >
              {savingRec && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Guardar destinatário
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
