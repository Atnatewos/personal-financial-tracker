/**
 * @file apps/web/src/hooks/useMutation.js
 *
 * `useMutation` — optimistic mutation helper backed by `queryCache`.
 *
 * Contract:
 *   const { mutate, loading } = useMutation(fn, { onSuccess, onError, invalidate });
 *
 * - `fn` performs the API call and returns the server response.
 * - `invalidate` is an array of cache-key prefixes to invalidate after the
 *   call completes (success or failure — the server may have partially
 *   succeeded before the error bubbled up).
 * - `onSuccess(response)` runs after invalidation; `onError(error)` runs on
 *   failure. Neither is required.
 *
 * The hook itself does not perform optimistic updates — callers do them
 * explicitly before invoking `mutate`, then roll back in `onError` if
 * needed. Keeping the cache writes at the callsite keeps mutations explicit
 * and easy to reason about.
 */

'use client';

import { useCallback, useState } from 'react';
import * as cache from '@/lib/queryCache';

/**
 * @template T
 * @param {() => Promise<T>} fn
 * @param {{
 *   invalidate?: string[],
 *   onSuccess?: (result: T) => void,
 *   onError?: (error: any) => void,
 * }} [options]
 */
export function useMutation(fn, options = {}) {
  const { invalidate = [], onSuccess, onError } = options;
  const [loading, setLoading] = useState(false);

  const mutate = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fn();
      for (const prefix of invalidate) cache.invalidate(prefix);
      onSuccess?.(result);
      return result;
    } catch (err) {
      for (const prefix of invalidate) cache.invalidate(prefix);
      onError?.(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fn, invalidate, onSuccess, onError]);

  return { mutate, loading };
}