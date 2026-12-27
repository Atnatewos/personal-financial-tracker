/**
 * @file apps/web/src/app/offline/page.jsx
 *
 * Fallback page shown by the service worker when the browser is offline and
 * no cached route is available. Deliberately tiny — no data fetches, no
 * auth dependencies — so it renders instantly from the SW cache.
 */

import Link from 'next/link';

export const metadata = {
  title: 'Offline — Babi Financials',
};

export default function OfflinePage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="text-center max-w-sm">
        <h1 className="font-heading font-bold text-2xl mb-2" style={{ color: 'var(--color-text-strong)' }}>
          You&rsquo;re offline
        </h1>
        <p className="text-sm mb-6" style={{ color: 'var(--color-text-muted)' }}>
          Babi Financials can&rsquo;t reach the server right now. Your previously loaded
          screens are still available from the cache.
        </p>
        <Link
          href="/home"
          className="inline-block px-4 py-2.5 rounded-xl text-xs font-semibold text-white"
          style={{ backgroundColor: 'var(--color-accent)' }}
        >
          Try Home
        </Link>
      </div>
    </div>
  );
}