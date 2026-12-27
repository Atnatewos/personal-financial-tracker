/**
 * @file apps/web/src/lib/queryCacheBootstrap.jsx
 *
 * Small client component that hydrates the query cache from IndexedDB once
 * per page load. Mounted inside the provider tree so the hydrated data is
 * available to every screen before it renders.
 *
 * Note: it renders nothing — purely side-effectful. Its job is done as soon
 * as `hydrate()` resolves, but we keep the component mounted so that any
 * future rehydration triggers (visibility change, focus) have a home.
 */

'use client';

import { useEffect } from 'react';
import { hydrate, clear } from '@/lib/queryCache';
import { useAuth } from '@/hooks/useAuth';

export function QueryCacheBootstrap() {
  const { user, loading } = useAuth();

  useEffect(() => {
    hydrate();
  }, []);

  // When the user logs out, wipe cached responses so a subsequent login
  // (potentially a different account) never sees the previous user's data.
  useEffect(() => {
    if (!loading && !user) {
      clear();
    }
  }, [user, loading]);

  return null;
}