'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import {
  apiRequest,
  getStoredActiveStoreId,
  getStoredTokens,
  registerAuthClearedHandler,
  saveStoredActiveStoreId,
  saveStoredTokens,
} from '@/lib/api';
import type { AuthResponse, MyStore, UserSummary } from '@/lib/types';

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
  user: UserSummary | null;
  ready: boolean;
  stores: MyStore[];
  storesLoading: boolean;
  activeStore: MyStore | null;
  setActiveStoreId: (id: string) => void;
  refreshStores: () => Promise<MyStore[]>;
  login: (email: string, password: string) => Promise<void>;
  register: (input: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within Providers');
  return ctx;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [ready, setReady] = useState(false);
  const [stores, setStores] = useState<MyStore[]>([]);
  const [storesLoading, setStoresLoading] = useState(false);
  const [activeStoreIdState, setActiveStoreIdState] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const notify = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  }, []);

  const setActiveStoreId = useCallback((id: string) => {
    setActiveStoreIdState(id);
    saveStoredActiveStoreId(id);
  }, []);

  const refreshStores = useCallback(async (): Promise<MyStore[]> => {
    if (!getStoredTokens()) {
      setStores([]);
      return [];
    }
    setStoresLoading(true);
    try {
      const list = await apiRequest<MyStore[]>('/me/stores', { auth: true });
      const safeList = Array.isArray(list) ? list : [];
      setStores(safeList);
      setActiveStoreIdState((prev) => {
        const stored = prev || getStoredActiveStoreId();
        if (stored && safeList.some((s) => s.id === stored)) return stored;
        const nextId = safeList[0]?.id ?? null;
        saveStoredActiveStoreId(nextId);
        return nextId;
      });
      return safeList;
    } catch {
      setStores([]);
      return [];
    } finally {
      setStoresLoading(false);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!getStoredTokens()) {
      setUser(null);
      setStores([]);
      return;
    }
    try {
      const profile = await apiRequest<UserSummary>('/users/me', { auth: true });
      setUser(profile);
    } catch {
      saveStoredTokens(null);
      setUser(null);
      setStores([]);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = registerAuthClearedHandler(() => {
      setUser(null);
      setStores([]);
    });
    (async () => {
      await refreshProfile();
      setReady(true);
    })();
    return unsubscribe;
  }, [refreshProfile]);

  useEffect(() => {
    if (user) {
      void refreshStores();
    } else {
      setStores([]);
      setActiveStoreIdState(null);
    }
  }, [user, refreshStores]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<AuthResponse>('/users/login', {
      method: 'POST',
      body: { email, password },
    });
    saveStoredTokens(data.tokens);
    setUser(data.user);
  }, []);

  const register = useCallback(
    async (input: { fullName: string; email: string; password: string; phone?: string }) => {
      const data = await apiRequest<AuthResponse>('/users/register', {
        method: 'POST',
        body: {
          fullName: input.fullName,
          email: input.email,
          password: input.password,
          phone: input.phone?.trim() || undefined,
        },
      });
      if (data.tokens?.accessToken) {
        saveStoredTokens(data.tokens);
        setUser(data.user);
      } else {
        await login(input.email, input.password);
      }
    },
    [login],
  );

  const logout = useCallback(async () => {
    try {
      if (getStoredTokens()) {
        await apiRequest('/users/logout', { method: 'POST', auth: true, body: {} });
      }
    } catch {
      // ignore
    } finally {
      saveStoredTokens(null);
      saveStoredActiveStoreId(null);
      setUser(null);
      setStores([]);
      setActiveStoreIdState(null);
    }
  }, []);

  const activeStore = useMemo(
    () => stores.find((s) => s.id === activeStoreIdState) ?? stores[0] ?? null,
    [stores, activeStoreIdState],
  );

  const toastValue = useMemo(() => ({ notify }), [notify]);
  const authValue = useMemo(
    () => ({
      user,
      ready,
      stores,
      storesLoading,
      activeStore,
      setActiveStoreId,
      refreshStores,
      login,
      register,
      logout,
      refreshProfile,
    }),
    [
      user,
      ready,
      stores,
      storesLoading,
      activeStore,
      setActiveStoreId,
      refreshStores,
      login,
      register,
      logout,
      refreshProfile,
    ],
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
