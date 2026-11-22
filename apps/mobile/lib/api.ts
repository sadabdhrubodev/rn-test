import * as SecureStore from 'expo-secure-store';

import { API_URL } from './config';

export const TOKEN_KEY = 'sd-user-token';

export type AppUser = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
};

export class AuthExpiredError extends Error {
  constructor(message = 'Session expired. Please sign in again.') {
    super(message);
    this.name = 'AuthExpiredError';
  }
}

type ApiOptions = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
};

/** JSON request with the SecureStore Bearer token attached (mobile auth). */
export async function api<T>(path: string, options?: ApiOptions): Promise<T> {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  const res = await fetch(`${API_URL}${path}`, {
    method: options?.method ?? 'GET',
    headers: {
      'content-type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers ?? {}),
    },
    body: options?.body === undefined ? undefined : JSON.stringify(options.body),
  });

  const data = (await res.json().catch(() => ({}))) as T & { message?: string };

  if (res.status === 401) {
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
    throw new AuthExpiredError(data.message);
  }
  if (!res.ok) {
    throw new Error(data.message ?? `Request failed: ${res.status}`);
  }
  return data;
}

export const authApi = {
  signup: (name: string, email: string, password: string) =>
    api<{ user: AppUser; token: string }>('/auth/signup', {
      method: 'POST',
      body: { name, email, password },
    }),
  login: (email: string, password: string) =>
    api<{ user: AppUser; token: string }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    }),
  me: () => api<{ user: AppUser }>('/auth/me'),
  logout: () => api<{ ok: true }>('/auth/logout', { method: 'POST' }),
};
