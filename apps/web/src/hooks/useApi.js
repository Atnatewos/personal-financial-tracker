/**
 * useApi — small data-fetching hook (fetch + loading + error + refresh).
 *
 * Usage:
 *   const { data, loading, error, refetch } = useApi(() => api.get('/wallets'));
 *
 * `deps` re-triggers the fetch when they change (like useEffect deps).
 * Provides a stable `refetch` so screens can refresh after mutations.
 */

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export function useApi(fetcher, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const run = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetcherRef.current();
      setData(result);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, error, refetch: run };
}