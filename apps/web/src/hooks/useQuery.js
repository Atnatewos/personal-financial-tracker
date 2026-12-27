/**
 * @file apps/web/src/hooks/useQuery.js
 *
 * `useQuery` — data hook backed by `queryCache`.
 *
 * Contract:
 *   const { data, loading, error, refetch } = useQuery(key, fetcher);
 *
 *  - First mount with a warm cache: renders instantly, revalidates in
 *    background (SWR-style).
 *  - First mount with a cold cache: shows `loading: true` while fetching.
 *  - `key` is any string (typically the API URL). When it changes, the hook
 *    re-subscribes and fetches.
 *  - `fetcher` must be stable across renders (wrap in `useCallback` or lift
 *    to module scope). It is only re-invoked when `key` changes or `refetch`
 *    is called.
 *  - `options.enabled` — when false, the hook does nothing (useful for
 *    conditional fetches like the edit modal's form data).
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
  const [data, setData] = useState(() => (key ? cache.get(key)?.data ?? null : null));
  const [loading, setLoading] = useState(false);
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

  useEffect(() => {
    if (!key || !enabled) return;
    const cached = cache.get(key);
    if (cached) {
      setData(cached.data);
      if (!cache.isFresh(key)) run();
      return;
    }
    run();
  }, [key, enabled, run]);

  const refetch = useCallback(() => run(), [run]);

  return { data, loading, error, refetch };
}