/**
 * @file apps/web/src/hooks/useQuery.js
 *
 * `useQuery` — data hook backed by `queryCache`.
 *
 * Hydration-safe: the very first render on the client returns `data: null`
 * (matching the server, which cannot read IndexedDB), then a `useEffect`
 * promotes the cached value into state. This avoids React's "initial UI
 * does not match what was rendered on the server" error whenever IndexedDB
 * hydrate populated the cache before the first paint.
 */

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as cache from '@/lib/queryCache';

/**
 * @param {string | null} key
 * @param {() => Promise<{ data: any }>} fetcher
 * @param {{ enabled?: boolean }} [options]
 */
export function useQuery(key, fetcher, options = {}) {
  const { enabled = true } = options;

  // Always start null — matches what the server renders (server has no
  // IndexedDB and no network for this request). The cache value is promoted
  // in useEffect below.
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(key) && enabled);
  const [error, setError] = useState(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  // Subscribe to cache updates for this key so mutations elsewhere
  // (invalidate → refetch) propagate without manual wiring.
  useEffect(() => {
    if (!key || !enabled) return undefined;
    const unsubscribe = cache.subscribe(key, (entry) => {
      if (entry) setData(entry.data);
    });
    return unsubscribe;
  }, [key, enabled]);

  const run = useCallback(async () => {
    if (!key || !enabled) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetcherRef.current();
      const next = res?.data ?? res;
      cache.set(key, next);
      setData(next);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [key, enabled]);

  // Hydrate from cache after mount — this is what keeps server/client
  // markup identical during hydration. Runs only after React has finished
  // attaching to the DOM.
  useEffect(() => {
    if (!key || !enabled) return;
    const cached = cache.get(key);
    if (cached) {
      setData(cached.data);
      setLoading(false);
      if (!cache.isFresh(key)) run();
      return;
    }
    run();
  }, [key, enabled, run]);

  const refetch = useCallback(() => run(), [run]);

  return { data, loading, error, refetch };
}