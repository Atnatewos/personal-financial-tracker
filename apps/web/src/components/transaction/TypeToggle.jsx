/**
 * @file apps/web/src/components/transaction/TypeToggle.jsx
 *
 * Segmented control: expense / income / transfer.
 * Config-driven label keys — no hardcoded strings.
 */

'use client';

import { ArrowDownCircle, ArrowUpCircle, Repeat } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';

const TYPES = [
  { value: 'expense', labelKey: 'expense', icon: ArrowUpCircle, accent: 'var(--color-warning)' },
  { value: 'income', labelKey: 'income', icon: ArrowDownCircle, accent: 'var(--color-success)' },
  { value: 'transfer', labelKey: 'transfer', icon: Repeat, accent: 'var(--color-accent)' },
];

export function TypeToggle({ value, onChange }) {
  const { t } = useI18n();
  return (
    <div
      className="grid grid-cols-3 p-1 rounded-2xl border"
      style={{
        backgroundColor: 'var(--color-surface-2)',
        borderColor: 'var(--color-border)',
      }}
    >
      {TYPES.map((type) => {
        const Icon = type.icon;
        const active = value === type.value;
        return (
          <button
            key={type.value}
            type="button"
            onClick={() => onChange(type.value)}
            className="py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5"
            style={{
              backgroundColor: active ? type.accent : 'transparent',
              color: active ? '#fff' : 'var(--color-text-muted)',
            }}
          >
            <Icon className="w-4 h-4" />
            {t(type.labelKey)}
          </button>
        );
      })}
    </div>
  );
}