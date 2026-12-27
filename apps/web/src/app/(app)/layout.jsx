/**
 * @file apps/web/src/app/(app)/layout.jsx
 *
 * Authenticated app shell — responsive layout around every authenticated page.
 * ≥1024px → left Sidebar + Header; <1024px → Header + fixed BottomNav.
 *
 * Auth guard:
 *  - Renders the shell immediately when a cached user exists (from AuthContext's
 *    synchronous snapshot). No full-page skeleton flash on navigation.
 *  - Only shows the "boot" skeleton on a truly cold load with no snapshot.
 *  - Redirects to `/` when the session probe returns null.
 */

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { Header } from '@/components/layout/Header';
import { Sidebar } from '@/components/layout/Sidebar';
import { BottomNav } from '@/components/layout/BottomNav';

export default function AppLayout({ children }) {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/');
    }
  }, [loading, user, router]);

  if (loading && !user) {
    return (
      <div className="app-shell">
        <div className="flex-1 p-6 space-y-4">
          <div
            className="h-10 rounded-2xl animate-pulse w-1/3"
            style={{ backgroundColor: 'var(--color-surface-2)' }}
          />
          <div
            className="h-32 rounded-2xl animate-pulse"
            style={{ backgroundColor: 'var(--color-surface-2)' }}
          />
          <div
            className="h-24 rounded-2xl animate-pulse"
            style={{ backgroundColor: 'var(--color-surface-2)' }}
          />
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="app-shell lg:flex-row">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 px-4 sm:px-6 lg:px-8 pt-4 pb-24 lg:pb-8">{children}</main>
      </div>
      <BottomNav />
    </div>
  );
}