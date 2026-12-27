/**
 * @file apps/web/src/hooks/useOnlineStatus.js
 *
 * Tracks `navigator.onLine` + online/offline events. SSR-safe: returns
 * `true` on the server so pages don't flash an "offline" pill before
 * hydration.
 */

'use client';

import { useEffect, useState } from 'react';

export function useOnlineStatus() {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    setOnline(typeof navigator === 'undefined' ? true : navigator.onLine);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return online;
}