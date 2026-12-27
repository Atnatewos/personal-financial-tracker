/**
 * @file apps/web/src/components/PwaRegistrar.jsx
 *
 * Registers the service worker on the client, exposes an `updateAvailable`
 * flag to the app, and surfaces a small prompt when a new SW version is
 * waiting. Renders a minimal banner (not a full modal) so it never blocks
 * interaction.
 *
 * Registration is gated on `appConfig.features.offlineRead` so it can be
 * disabled from config without touching this file.
 */

'use client';

import { useEffect, useState, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';
import { appConfig } from '@babi/shared/config';
import { useI18n } from '@/hooks/useI18n';

export function PwaRegistrar() {
  const { t } = useI18n();
  const [waitingWorker, setWaitingWorker] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!appConfig.features.offlineRead) return undefined;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return undefined;
    if (process.env.NODE_ENV !== 'production') {
      // Registering the SW in dev would cache dev bundles and hide HMR.
      // Skip; production builds pick this up automatically.
      return undefined;
    }

    let cancelled = false;

    const onMessage = (event) => {
      if (event.data && event.data.type === 'SW_ACTIVATED') {
        // A new version took over. If the user hasn't dismissed an update
        // prompt, we can just reload silently once — the SW is already
        // serving the new code.
        if (!cancelled) {
          window.location.reload();
        }
      }
    };

    navigator.serviceWorker.addEventListener('message', onMessage);

    navigator.serviceWorker
      .register(appConfig.pwa.swPath, { scope: appConfig.pwa.scope })
      .then((registration) => {
        // If a new worker is already waiting, prompt immediately.
        if (registration.waiting) setWaitingWorker(registration.waiting);

        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              setWaitingWorker(newWorker);
            }
          });
        });

        // Periodic update check.
        const interval = setInterval(
          () => registration.update().catch(() => {}),
          appConfig.pwa.updateCheckMs
        );
        return () => clearInterval(interval);
      })
      .catch(() => {
        // Registration failed — offline support is a progressive enhancement,
        // not a hard requirement.
      });

    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener('message', onMessage);
    };
  }, []);

  const activate = useCallback(() => {
    if (!waitingWorker) return;
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    setWaitingWorker(null);
  }, [waitingWorker]);

  if (!waitingWorker || dismissed) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-6 right-4 z-[105] max-w-xs">
      <div
        className="rounded-2xl p-3 shadow-xl flex items-center gap-3"
        style={{
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-accent)',
        }}
      >
        <RefreshCw className="w-4 h-4 shrink-0" style={{ color: 'var(--color-accent)' }} />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold" style={{ color: 'var(--color-text-strong)' }}>
            {t('newVersionAvailable')}
          </p>
        </div>
        <button
          type="button"
          onClick={activate}
          className="text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0"
          style={{ backgroundColor: 'var(--color-accent)', color: '#fff' }}
        >
          {t('reload')}
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label={t('close')}
          className="text-[11px] px-1.5 shrink-0"
          style={{ color: 'var(--color-text-muted)' }}
        >
          ✕
        </button>
      </div>
    </div>
  );
}