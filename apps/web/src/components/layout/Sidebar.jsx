/**
 * @file apps/web/src/components/layout/Sidebar.jsx
 *
 * Desktop sidebar — brand from `appConfig.branding`, nav items point at
 * `routes.web.*`. Prefetches the route chunk on hover/focus so navigations
 * feel instant.
 */

'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  List,
  PlusCircle,
  Handshake,
  PieChart,
  Settings as SettingsIcon,
} from 'lucide-react';
import { appConfig, routes } from '@babi/shared/config';
import { useI18n } from '@/hooks/useI18n';

export const NAV_ITEMS = [
  { id: 'home', href: routes.web.home, icon: Home, labelKey: 'navHome' },
  { id: 'history', href: routes.web.history, icon: List, labelKey: 'navHistory' },
  { id: 'add', href: routes.web.add, icon: PlusCircle, labelKey: 'navAdd', primary: true },
  { id: 'debts', href: routes.web.debts, icon: Handshake, labelKey: 'navDebts' },
  { id: 'stats', href: routes.web.stats, icon: PieChart, labelKey: 'navStats' },
];

export function Sidebar() {
  const { t } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const { branding } = appConfig;

  /**
   * Warm the route chunk on hover/focus so the click feels instant.
   * Idempotent — Next.js deduplicates prefetch calls.
   */
  const prefetch = (href) => {
    try {
      router.prefetch(href);
    } catch {
      // Prefetch failure is non-fatal.
    }
  };

  return (
    <aside
      className="hidden lg:flex lg:flex-col lg:w-60 shrink-0 border-r min-h-screen p-4 gap-2"
      style={{
        backgroundColor: 'var(--color-surface)',
        borderColor: 'var(--color-border)',
      }}
    >
      <div className="mb-4 px-2">
        <Link
          href={routes.web.home}
          className="flex items-center gap-2.5"
          onMouseEnter={() => prefetch(routes.web.home)}
          onFocus={() => prefetch(routes.web.home)}
        >
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{
              background: 'linear-gradient(135deg, var(--color-accent), #0044aa)',
            }}
          >
            <span className="font-heading font-bold text-lg text-white italic">
              {branding.mark}
            </span>
          </div>
          <div>
            <h1 className="font-heading font-bold text-lg tracking-wide leading-none italic">
              <span style={{ color: 'var(--color-text)' }}>{branding.title} </span>
              <span style={{ color: 'var(--color-accent)' }}>{branding.titleAccent}</span>
            </h1>
          </div>
        </Link>
      </div>

      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
          if (item.primary) {
            return (
              <Link
                key={item.id}
                href={item.href}
                onMouseEnter={() => prefetch(item.href)}
                onFocus={() => prefetch(item.href)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-2xl font-heading font-bold uppercase tracking-wider text-sm text-white mt-2 mb-1"
                style={{
                  background: 'linear-gradient(135deg, var(--color-warning), #c2410c)',
                  boxShadow: 'var(--shadow-glow-signal)',
                }}
              >
                <Icon className="w-5 h-5" />
                {t(item.labelKey)}
              </Link>
            );
          }
          return (
            <Link
              key={item.id}
              href={item.href}
              onMouseEnter={() => prefetch(item.href)}
              onFocus={() => prefetch(item.href)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors"
              style={{
                backgroundColor: active ? 'var(--color-surface-2)' : 'transparent',
                color: active ? 'var(--color-accent)' : 'var(--color-text-muted)',
              }}
            >
              <Icon className="w-5 h-5" />
              {t(item.labelKey)}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto">
        <Link
          href={routes.web.settings}
          onMouseEnter={() => prefetch(routes.web.settings)}
          onFocus={() => prefetch(routes.web.settings)}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors"
          style={{ color: 'var(--color-text-muted)' }}
        >
          <SettingsIcon className="w-5 h-5" />
          {t('settingsTitle')}
        </Link>
      </div>
    </aside>
  );
}