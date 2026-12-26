/**
 * @file apps/web/src/contexts/AuthContext.jsx
 *
 * Auth state — session user + login/register/logout.
 * API paths come from `routes.api.auth.*`.
 */

'use client';

import { createContext, useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { routes } from '@babi/shared/config';

export const AuthContext = createContext({
  user: null,
  loading: true,
  refresh: async () => {},
  login: async () => {},
  register: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await api.get(routes.api.auth.session);
      setUser(res.data?.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async ({ email, phone, password }) => {
    const res = await api.post(routes.api.auth.login, { email, phone, password });
    setUser(res.data?.user || null);
    return res;
  }, []);

  const register = useCallback(async ({ name, email, phone, password }) => {
    const res = await api.post(routes.api.auth.register, { name, email, phone, password });
    setUser(res.data?.user || null);
    return res;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post(routes.api.auth.logout);
    } catch {
      // clear local state regardless
    }
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, refresh, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}