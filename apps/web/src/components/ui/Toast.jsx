/**
 * @file apps/web/src/components/ui/Toast.jsx
 *
 * Toast portal renderer — the state lives in ToastContext.
 * Uses `useToast()` to display, or just render `<Toast />` inside the provider.
 */

'use client';

import { useToast } from '@/hooks/useToast';

export function Toast() {
  const { message } = useToast();
  if (!message) return null;

  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] pointer-events-none">
      <div
        className="px-4 py-2.5 rounded-full shadow-xl text-xs font-semibold flex items-center gap-2"
        style={{
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-accent)',
          color: 'var(--color-text-strong)',
        }}
      >
        <span
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: 'var(--color-accent)' }}
        />
        {message}
      </div>
    </div>
  );
}