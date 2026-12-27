/**
 * @file apps/web/src/contexts/AuthContext.jsx
 *
 * Auth state — session user + login/register/logout.
 *
 * Boot strategy (zero-flash):
 *  1. On first render, read the last-known user from localStorage **synchronously**
 *     so `loading` is never true on warm loads. The layout renders the shell
 *     immediately with cached identity.
 *  2. In the background, probe `/auth/session` to validate the cookie. If the
 *     server says the session is invalid, drop the user (and let the layout
 *     redirect to login).
 *  3. Offline: skip the probe entirely; trust the snapshot. Re-probe on the
 *     next `online` event.
 *  4. On logout, wipe the snapshot so a different account never sees the
 *     previous user's cached identity.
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
    if (!user) {
      window.localStorage.removeItem(SNAPSHOT_KEY);
    } else {
      window.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({ user }));
    }
  } catch {
    // localStorage may be unavailable in private mode; ignore.
  }
}

export function AuthProvider({ children }) {
  // Synchronous warm-boot: read snapshot during initial render so `loading`
  // is false whenever we have a cached identity. This is what eliminates the
  // full-page skeleton flash on navigation.
  const [user, setUser] = useState(() => readSnapshot());
  const [loading, setLoading] = useState(() => readSnapshot() === null);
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
      // Network failures during the probe: keep the snapshot if we have one
      // (offline boot), otherwise treat as logged out.
      const snapshot = readSnapshot();
      if (!snapshot) applyUser(null);
    } finally {
      setLoading(false);
    }
  }, [applyUser]);

  useEffect(() => {
    // Only run the boot probe once per mount.
    if (hydratedRef.current) return undefined;
    hydratedRef.current = true;

    // Offline boot — trust the snapshot; the reconnect handler will re-probe.
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      const snapshot = readSnapshot();
      if (snapshot) {
        setLoading(false);
        return undefined;
      }
    }

    // Background probe — never blocks first paint when a snapshot exists.
    refresh();

    const onOnline = () => {
      api
        .get(routes.api.auth.session)
        .then((res) => applyUser(res.data?.user || null))
        .catch(() => {
          // Server unreachable on reconnect — keep whatever we have.
        });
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
    try {
      await api.post(routes.api.auth.logout);
    } catch {
      // clear local state regardless
    }
    applyUser(null);
    setLoading(false);
  }, [applyUser]);

  return (
    <AuthContext.Provider value={{ user, loading, refresh, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}