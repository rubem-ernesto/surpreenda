'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import {
  apiRequest,
  getStoredTokens,
  registerAuthClearedHandler,
  saveStoredTokens,
} from '@/lib/api';
import type { AdminAuthResponse, AdminSummary } from '@/lib/types';

interface Toast {
  id: string;
  message: string;
  tone: 'success' | 'error';
}

interface ToastContextValue {
  notify: (message: string, tone?: 'success' | 'error') => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within Providers');
  return ctx;
}

interface AuthContextValue {
  admin: AdminSummary | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  setupInitial: (input: { fullName: string; email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within Providers');
  return ctx;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminSummary | null>(null);
  const [ready, setReady] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const notify = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  }, []);

  const loadProfile = useCallback(async () => {
    if (!getStoredTokens()) {
      setAdmin(null);
      return;
    }
    try {
      const profile = await apiRequest<AdminSummary>('/admins/me', { auth: true });
      setAdmin(profile);
    } catch {
      saveStoredTokens(null);
      setAdmin(null);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = registerAuthClearedHandler(() => setAdmin(null));
    (async () => {
      await loadProfile();
      setReady(true);
    })();
    return unsubscribe;
  }, [loadProfile]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<AdminAuthResponse>('/admins/login', {
      method: 'POST',
      body: { email, password },
    });
    saveStoredTokens(data.tokens);
    setAdmin(data.admin);
  }, []);

  const setupInitial = useCallback(
    async (input: { fullName: string; email: string; password: string }) => {
      const data = await apiRequest<AdminAuthResponse>('/admins/setup', {
        method: 'POST',
        body: input,
      });
      saveStoredTokens(data.tokens);
      setAdmin(data.admin);
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      if (getStoredTokens()) {
        await apiRequest('/admins/logout', { method: 'POST', auth: true, body: {} });
      }
    } catch {
      // ignore
    } finally {
      saveStoredTokens(null);
      setAdmin(null);
    }
  }, []);

  const toastValue = useMemo(() => ({ notify }), [notify]);
  const authValue = useMemo(
    () => ({ admin, ready, login, setupInitial, logout }),
    [admin, ready, login, setupInitial, logout],
  );

  return (
    <ToastContext.Provider value={toastValue}>
      <AuthContext.Provider value={authValue}>
        {children}
        <div
          aria-live="polite"
          className="pointer-events-none fixed right-4 bottom-24 z-50 flex flex-col gap-2 sm:right-6 md:bottom-6"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-center gap-2.5 rounded-[14px] border px-4 py-3 text-sm font-medium shadow-[var(--shadow-dock)] backdrop-blur-md ${
                toast.tone === 'success'
                  ? 'border-forest-800 bg-forest-950/95 text-white'
                  : 'border-rose-200 bg-white/95 text-rose-700'
              }`}
            >
              {toast.tone === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-forest-300" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              )}
              <span>{toast.message}</span>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== toast.id))}
                className="ml-1 opacity-70 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </AuthContext.Provider>
    </ToastContext.Provider>
  );
}
