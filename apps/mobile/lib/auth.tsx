import * as SecureStore from 'expo-secure-store';
import type { ReactNode } from 'react';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { type AppUser, authApi, TOKEN_KEY } from './api';

export type AuthStatus = 'loading' | 'authed' | 'guest';

type AuthContextValue = {
  status: AuthStatus;
  user: AppUser | null;
  signup: (name: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AppUser | null>(null);

  useEffect(() => {
    (async () => {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);
      if (!token) {
        setStatus('guest');
        return;
      }
      try {
        const { user } = await authApi.me();
        setUser(user);
        setStatus('authed');
      } catch {
        // 401 already cleared the token in api(); anything else -> guest,
        // user signs in again when online.
        setUser(null);
        setStatus('guest');
      }
    })();
  }, []);

  const signup = useCallback(async (name: string, email: string, password: string) => {
    const { user, token } = await authApi.signup(name, email, password);
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    setUser(user);
    setStatus('authed');
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { user, token } = await authApi.login(email, password);
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    setUser(user);
    setStatus('authed');
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Best effort — session may already be gone server-side.
    }
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
    setUser(null);
    setStatus('guest');
  }, []);

  const value = useMemo(
    () => ({ status, user, signup, login, logout }),
    [status, user, signup, login, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
