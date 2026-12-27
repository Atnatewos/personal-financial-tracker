/**
 * @file apps/web/src/contexts/AuthContext.jsx
 *
 * Auth state — session user + login/register/logout.
 *
 * Offline behavior:
 *  - On mount, if `navigator.onLine === false`, skip the /auth/session probe
 *    and restore the last-known user from localStorage. This avoids a
 *    flash-to-login when the user opens the installed PWA on a plane.
 *  - On reconnect (`online` event), re-probe silently. If the session is
 *    invalid, the user is dropped to `/login` via the normal layout guard.
 *  - On logout, the snapshot is cleared so a different user can never see
 *    the previous user's cached identity.
 */

'use client';

import { createContext, useCallback, useEffect, useState } from 'react';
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

/** localStorage snapshot key — read/write via this module only. */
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
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const applyUser = useCallback((nextUser) => {
    setUser(nextUser);
    writeSnapshot(nextUser);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await api.get(routes.api.auth.session);
      applyUser(res.data?.user || null);
    } catch {
      // Network failures during the initial probe: keep the snapshot if we
      // have one (offline boot), otherwise treat as logged out.
      const snapshot = readSnapshot();
      if (!snapshot) applyUser(null);
    } finally {
      setLoading(false);
    }
  }, [applyUser]);

  useEffect(() => {
    // Offline boot — trust the last-known snapshot; the reconnect handler
    // below will re-probe when the network returns.
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      const snapshot = readSnapshot();
      if (snapshot) {
        setUser(snapshot);
        setLoading(false);
        return undefined;
      }
    }
    refresh();

    const onOnline = () => {
      // Network came back — re-validate the session silently.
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
    return res;
  }, [applyUser]);

  const register = useCallback(async ({ name, email, phone, password }) => {
    const res = await api.post(routes.api.auth.register, { name, email, phone, password });
    applyUser(res.data?.user || null);
    return res;
  }, [applyUser]);

  const logout = useCallback(async () => {
    try {
      await api.post(routes.api.auth.logout);
    } catch {
      // clear local state regardless
    }
    applyUser(null);
  }, [applyUser]);

  return (
    <AuthContext.Provider value={{ user, loading, refresh, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}