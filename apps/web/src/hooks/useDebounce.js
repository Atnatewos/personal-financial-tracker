/**
 * useDebounce — debounce a fast-changing value (e.g. search input).
 * Returns the debounced value after `delay` ms of quiet.
 */

'use client';

import { useEffect, useState } from 'react';

export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}