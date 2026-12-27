/**
 * @file apps/web/src/contexts/AuthContext.jsx
 *
 * Auth state — session user + login/register/logout.
 *
 * Hydration-safe: `user` and `loading` start as `null` / `true` on both the
 * server and the client's first render, matching what SSR produces. The
 * localStorage snapshot is promoted to state inside `useEffect`, so the tree
 * never diverges during hydration.
 *
 * Probe strategy:
 *   - First render (server + client hydration): no user, loading=true.
 *   - useEffect runs post-hydration:
 *       * snapshot present → seed user, loading=false → background probe
 *       * no snapshot → probe immediately (loading stays true until result)
 *   - Offline: probe skipped, snapshot trusted; re-probe on `online`.
 */

'use client';

import { createContext, useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { appConfig, routes } from '@babi/shared/config';

export const AuthContext = createContext({
  user: null,
  loading: true,
  refresh: async () => {},
  login: async () => {},
  register: async () => {},
  logout: async () => {},
});

const SNAPSHOT_KEY = appConfig.storageKeys.authSnapshot;

function readSnapshot() {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.user ? parsed.user : null;
  } catch {
    return null;
  }
}

function writeSnapshot(user) {
  try {
    if (typeof window === 'undefined') return;
    if (!user) window.localStorage.removeItem(SNAPSHOT_KEY);
    else window.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({ user }));
  } catch {
    // localStorage may be unavailable in private mode; ignore.
  }
}

export function AuthProvider({ children }) {
  // Always start null / loading — matches SSR. Snapshot promoted in useEffect.
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const hydratedRef = useRef(false);

  const applyUser = useCallback((nextUser) => {
    setUser(nextUser);
    writeSnapshot(nextUser);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await api.get(routes.api.auth.session);
      applyUser(res.data?.user || null);
    } catch {
      const snapshot = readSnapshot();
      if (!snapshot) applyUser(null);
    } finally {
      setLoading(false);
    }
  }, [applyUser]);

  useEffect(() => {
    if (hydratedRef.current) return undefined;
    hydratedRef.current = true;

    // Promote the snapshot to state BEFORE the network probe — instant
    // identity on reload, matching the old synchronous warm-boot behaviour
    // without breaking hydration (this runs after first paint).
    const snapshot = readSnapshot();
    if (snapshot) {
      setUser(snapshot);
      setLoading(false);
    }

    // Offline: trust the snapshot; skip network.
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      if (snapshot) return undefined;
    }

    refresh();

    const onOnline = () => {
      api
        .get(routes.api.auth.session)
        .then((res) => applyUser(res.data?.user || null))
        .catch(() => {});
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [refresh, applyUser]);

  const login = useCallback(async ({ email, phone, password }) => {
    const res = await api.post(routes.api.auth.login, { email, phone, password });
    applyUser(res.data?.user || null);
    setLoading(false);
    return res;
  }, [applyUser]);

  const register = useCallback(async ({ name, email, phone, password }) => {
    const res = await api.post(routes.api.auth.register, { name, email, phone, password });
    applyUser(res.data?.user || null);
    setLoading(false);
    return res;
  }, [applyUser]);

  const logout = useCallback(async () => {
    try { await api.post(routes.api.auth.logout); } catch {}
    applyUser(null);
    setLoading(false);
  }, [applyUser]);

  return (
    <AuthContext.Provider value={{ user, loading, refresh, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}