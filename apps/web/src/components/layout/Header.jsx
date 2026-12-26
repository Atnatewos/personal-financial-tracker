/**
 * @file apps/web/src/components/layout/Header.jsx
 *
 * Global top header — brand strings from `appConfig.branding`.
 */

'use client';

import Link from 'next/link';
import { Settings as SettingsIcon } from 'lucide-react';
import { appConfig, routes } from '@babi/shared/config';
import { useI18n } from '@/hooks/useI18n';
import { ThemeToggle } from './ThemeToggle';
import { LangSwitcher } from './LangSwitcher';

export function Header() {
  const { t } = useI18n();
  const { branding } = appConfig;

  return (
    <header
      className="sticky top-0 z-30 backdrop-blur border-b"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--color-bg) 92%, transparent)',
        borderColor: 'var(--color-border)',
      }}
    >
      <div className="px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
        <Link href={routes.web.home} className="flex items-center gap-2.5 min-w-0">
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
          <div className="min-w-0">
            <h1 className="font-heading font-bold text-xl tracking-wide leading-none italic">
              <span style={{ color: 'var(--color-text)' }}>{branding.title} </span>
              <span style={{ color: 'var(--color-accent)' }}>{branding.titleAccent}</span>
            </h1>
            <p
              className="text-[10px] font-medium tracking-wider uppercase mt-0.5 truncate"
              style={{ color: 'var(--color-text-muted)' }}
            >
              {branding.tagline}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LangSwitcher />
          <Link
            href={routes.web.settings}
            aria-label={t('settingsTitle')}
            className="p-2 rounded-full transition-colors flex items-center justify-center"
            style={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              color: 'var(--color-text)',
            }}
          >
            <SettingsIcon className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}