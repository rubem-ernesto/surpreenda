import type { AuthResponse, AuthTokens } from './types';

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1'
).replace(/\/+$/, '');

export const STOREFRONT_URL = (
  process.env.NEXT_PUBLIC_STOREFRONT_URL || 'http://localhost:3001'
).replace(/\/+$/, '');

const STORAGE_KEY = 'surpreenda_stores_tokens';
const ACTIVE_STORE_KEY = 'surpreenda_stores_active_id';

export class ApiError extends Error {
  statusCode: number;
  code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function getStoredTokens(): AuthTokens | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthTokens>;
    if (parsed.accessToken && parsed.refreshToken) {
      return { accessToken: parsed.accessToken, refreshToken: parsed.refreshToken };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStoredTokens(tokens: AuthTokens | null): void {
  if (typeof window === 'undefined') return;
  if (!tokens) window.localStorage.removeItem(STORAGE_KEY);
  else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
}

export function getStoredActiveStoreId(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(ACTIVE_STORE_KEY);
}

export function saveStoredActiveStoreId(storeId: string | null): void {
  if (typeof window === 'undefined') return;
  if (!storeId) window.localStorage.removeItem(ACTIVE_STORE_KEY);
  else window.localStorage.setItem(ACTIVE_STORE_KEY, storeId);
}

let refreshInFlight: Promise<AuthTokens | null> | null = null;
let onAuthCleared: (() => void) | null = null;

export function registerAuthClearedHandler(handler: () => void): () => void {
  onAuthCleared = handler;
  return () => {
    if (onAuthCleared === handler) onAuthCleared = null;
  };
}

async function refreshTokens(): Promise<AuthTokens | null> {
  const current = getStoredTokens();
  if (!current?.refreshToken) return null;

  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/users/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: current.refreshToken }),
        });
        if (!res.ok) {
          saveStoredTokens(null);
          onAuthCleared?.();
          return null;
        }
        const data = (await res.json()) as Partial<AuthResponse> & Partial<AuthTokens>;
        const nextTokens =
          data.tokens?.accessToken && data.tokens?.refreshToken
            ? data.tokens
            : data.accessToken && data.refreshToken
              ? { accessToken: data.accessToken, refreshToken: data.refreshToken }
              : null;
        if (!nextTokens) {
          saveStoredTokens(null);
          onAuthCleared?.();
          return null;
        }
        saveStoredTokens(nextTokens);
        return nextTokens;
      } catch {
        return null;
      } finally {
        refreshInFlight = null;
      }
    })();
  }

  return refreshInFlight;
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  auth?: boolean;
  query?: Record<string, string | number | boolean | undefined | null>;
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | boolean | undefined | null>,
): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalized}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, auth = false, query, headers: customHeaders, ...rest } = options;
  const url = buildUrl(path, query);

  const execute = async (accessToken?: string): Promise<Response> => {
    const headers = new Headers(customHeaders);
    if (body !== undefined && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
    return fetch(url, {
      ...rest,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
  };

  let tokens = auth ? getStoredTokens() : null;
  let response = await execute(tokens?.accessToken);

  if (response.status === 401 && auth && tokens?.refreshToken) {
    const rotated = await refreshTokens();
    if (rotated?.accessToken) {
      tokens = rotated;
      response = await execute(rotated.accessToken);
    }
  }

  if (!response.ok) {
    let payload: { statusCode?: number; error?: string; message?: string | string[] } = {};
    try {
      payload = (await response.json()) as typeof payload;
    } catch {
      payload = {};
    }
    const rawMessage = Array.isArray(payload.message)
      ? payload.message.join(' ')
      : payload.message || `Pedido falhou (${response.status}).`;
    throw new ApiError(
      payload.statusCode ?? response.status,
      payload.error ?? 'API_ERROR',
      rawMessage,
    );
  }

  if (response.status === 204) return undefined as T;
  const text = await response.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}
