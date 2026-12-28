'use client';

import React, { useEffect, useState } from 'react';
import { KeyRound, Loader2, LogOut, User } from 'lucide-react';
import { useAuth, useToast } from '@/components/providers';
import { apiRequest } from '@/lib/api';
import { getErrorMessage } from '@/lib/format';

export default function SellerAccountPage() {
  const { user, logout, refreshProfile } = useAuth();
  const { notify } = useToast();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhone(user.phone || '');
    }
  }, [user]);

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
      notify('Palavra-passe atualizada.');
    } catch (err) {
      notify(getErrorMessage(err, 'Erro ao alterar palavra-passe.'), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[22px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-ink">{user.fullName}</h1>
          <p className="text-sm text-ink-secondary">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="inline-flex h-10 w-fit items-center gap-2 rounded-full border border-border-subtle bg-canvas px-4 text-xs font-bold text-ink hover:bg-rose-50 hover:text-rose-700"
        >
          <LogOut className="h-3.5 w-3.5" />
          Terminar sessão
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <form
          onSubmit={handleSaveProfile}
          className="space-y-4 rounded-[20px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)]"
        >
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-forest-800" />
            <h2 className="text-base font-bold text-ink">Dados da conta</h2>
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
              className="h-10 w-full rounded-[12px] border border-border-subtle bg-canvas px-3 text-sm outline-none focus:border-forest-500"
            />
          </label>
          <button
            type="submit"
            disabled={savingProfile}
            className="flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-xs font-bold text-white hover:bg-forest-900 disabled:opacity-60"
          >
            {savingProfile && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Guardar alterações
          </button>
        </form>

        <form
          onSubmit={handleChangePassword}
          className="space-y-4 rounded-[20px] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-card)]"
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
            className="flex h-10 items-center gap-2 rounded-full border border-border-subtle bg-canvas px-5 text-xs font-bold text-ink hover:bg-forest-50 disabled:opacity-60"
          >
            {savingPassword && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Atualizar palavra-passe
          </button>
        </form>
      </div>
    </div>
  );
}
