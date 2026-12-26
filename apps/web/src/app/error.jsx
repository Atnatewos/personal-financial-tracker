/**
 * Root error boundary.
 *
 * Next.js App Router requires `error.jsx` to be a Client Component.
 */

'use client';

import { useEffect } from 'react';

export default function ErrorBoundary({ error, reset }) {
  useEffect(() => {
    // eslint-disable-next-line no-console
    console.error('[babi-web] unhandled error:', error);
  }, [error]);

  return (
    <div className="app-shell items-center justify-center p-6">
      <div className="w-full max-w-sm text-center space-y-4">
        <div
          className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-2xl"
          style={{ backgroundColor: 'var(--color-surface)' }}
        >
          ⚠️
        </div>
        <h2 className="font-heading font-bold text-xl">Something went wrong</h2>
        <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
          {error?.message || 'An unexpected error occurred.'}
        </p>
        <button
          onClick={() => reset()}
          className="w-full py-3 rounded-2xl font-heading font-bold uppercase text-white"
          style={{ backgroundColor: 'var(--color-accent)' }}
        >
          Try again
        </button>
      </div>
    </div>
  );
}