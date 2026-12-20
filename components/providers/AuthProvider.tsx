'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { apiFetch } from '@/lib/api';

export type SessionUser = {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  created_at: string;
};

type AuthValue = {
  user: SessionUser | null;
  ready: boolean;
  isAdmin: boolean;
  refresh: () => Promise<SessionUser | null>;
  signOut: () => Promise<void>;
  setUser: (user: SessionUser | null) => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children, initialUser = null }: { children: ReactNode; initialUser?: SessionUser | null }) {
  const [user, setUser] = useState<SessionUser | null>(initialUser);
  const [ready, setReady] = useState(Boolean(initialUser));

  const refresh = useCallback(async () => {
    const result = await apiFetch<{ user: SessionUser | null }>('/api/auth/me', { cache: 'no-store' });
    const next = result.ok ? result.data.user : null;
    setUser(next);
    setReady(true);
    return next;
  }, []);

  useEffect(() => {
    if (!ready) void refresh();
  }, [ready, refresh]);

  const signOut = useCallback(async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
  }, []);

  const value = useMemo<AuthValue>(
    () => ({ user, ready, isAdmin: user?.role === 'admin', refresh, signOut, setUser }),
    [user, ready, refresh, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}