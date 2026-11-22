import { ENV } from './env';

export const API_URL = ENV.NEXT_PUBLIC_API_URL;

export type AdminUser = {
  id: string;
  email: string;
  name: string;
  isSuperAdmin: boolean;
  status: string;
};

export type AdminUserListItem = {
  id: string;
  name: string;
  email: string;
  isBanned: boolean;
  createdAt: string;
};

export type AdminUserList = {
  users: AdminUserListItem[];
  total: number;
  page: number;
  limit: number;
};

async function req(path: string, init?: RequestInit) {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error((data as { message?: string }).message ?? `Request failed: ${res.status}`);
  return data;
}

export const adminApi = {
  login: (email: string, password: string) =>
    req('/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }) as Promise<{
      user: AdminUser;
    }>,
  me: () => req('/admin/auth/me') as Promise<{ user: AdminUser }>,
  logout: () => req('/admin/auth/logout', { method: 'POST' }) as Promise<{ ok: true }>,
  users: (page = 1, limit = 20) =>
    req(`/admin/users?page=${page}&limit=${limit}`) as Promise<AdminUserList>,
};
