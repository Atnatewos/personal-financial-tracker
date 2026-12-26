/**
 * Root 404 page.
 */

import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="app-shell items-center justify-center p-6">
      <div className="w-full max-w-sm text-center space-y-4">
        <h2 className="font-heading font-bold text-3xl">404</h2>
        <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
          That page doesn&apos;t exist.
        </p>
        <Link
          href="/home"
          className="inline-block px-6 py-3 rounded-2xl font-heading font-bold uppercase text-white"
          style={{ backgroundColor: 'var(--color-accent)' }}
        >
          Go home
        </Link>
      </div>
    </div>
  );
}