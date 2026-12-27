/**
 * @file apps/web/src/components/layout/OfflinePill.jsx
 *
 * Small floating pill shown at the top of the viewport when the browser is
 * offline. Disappears automatically when connectivity returns.
 *
 * Rendered inside the root layout (above the provider tree's children) so
 * it appears over both authenticated and auth screens.
 */

'use client';

import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useI18n } from '@/hooks/useI18n';

export function OfflinePill() {
  const online = useOnlineStatus();
  const { t } = useI18n();

  if (online) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-[110] pointer-events-none"
    >
      <div
        className="px-3 py-1.5 rounded-full shadow-lg text-[11px] font-semibold flex items-center gap-1.5"
        style={{
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-warning)',
          color: 'var(--color-warning)',
        }}
      >
        <WifiOff className="w-3.5 h-3.5" />
        {t('offlinePill')}
      </div>
    </div>
  );
}