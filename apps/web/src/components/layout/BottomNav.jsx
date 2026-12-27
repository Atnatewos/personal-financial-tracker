/**
 * @file apps/web/src/components/layout/BottomNav.jsx
 *
 * Mobile bottom navigation (hidden on ≥1024px where Sidebar takes over).
 * Prefetches the route chunk on pointer/touch so taps feel instant.
 */

'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useI18n } from '@/hooks/useI18n';
import { NAV_ITEMS } from './Sidebar';

export function BottomNav() {
  const { t } = useI18n();
  const pathname = usePathname();
  const router = useRouter();

  const prefetch = (href) => {
    try {
      router.prefetch(href);
    } catch {
      // Prefetch failure is non-fatal.
    }
  };

  return (
    <nav
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 backdrop-blur border-t px-2 py-2 flex items-center justify-around"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--color-bg) 92%, transparent)',
        borderColor: 'var(--color-border)',
      }}
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);

        // Center floating + button
        if (item.primary) {
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-label={t(item.labelKey)}
              onTouchStart={() => prefetch(item.href)}
              onMouseEnter={() => prefetch(item.href)}
              onFocus={() => prefetch(item.href)}
              className="-mt-6 w-14 h-14 rounded-2xl text-white flex items-center justify-center shadow-xl active:scale-90 transition-transform"
              style={{
                background: 'linear-gradient(135deg, var(--color-warning), #c2410c)',
                border: '4px solid var(--color-bg)',
                boxShadow: 'var(--shadow-glow-signal)',
              }}
            >
              <Icon className="w-6 h-6" strokeWidth={2.5} />
            </Link>
          );
        }

        return (
          <Link
            key={item.id}
            href={item.href}
            onTouchStart={() => prefetch(item.href)}
            onMouseEnter={() => prefetch(item.href)}
            onFocus={() => prefetch(item.href)}
            className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-colors"
            style={{
              color: active ? 'var(--color-accent)' : 'var(--color-text-muted)',
            }}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] font-semibold mt-0.5">{t(item.labelKey)}</span>
          </Link>
        );
      })}
    </nav>
  );
}