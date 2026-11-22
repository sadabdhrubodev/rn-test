'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { type AdminUser, adminApi } from '@/lib/api';

export function Topbar() {
  const router = useRouter();
  const [user, setUser] = useState<AdminUser | null>(null);

  useEffect(() => {
    adminApi
      .me()
      .then((d) => setUser(d.user))
      .catch(() => router.replace('/login'));
  }, [router]);

  async function onLogout() {
    await adminApi.logout().catch(() => undefined);
    router.replace('/login');
  }

  return (
    <header className="flex h-15 items-center justify-between border-b border-gray-200 bg-white px-6">
      <strong>Dashboard</strong>
      <div className="flex items-center gap-3 text-sm">
        <span className="text-gray-600">{user ? `${user.name} (${user.email})` : '...'}</span>
        <button
          type="button"
          onClick={onLogout}
          className="cursor-pointer rounded-md border border-gray-300 px-3 py-1.5 hover:bg-gray-50"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
