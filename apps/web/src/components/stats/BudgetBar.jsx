/**
 * @file apps/web/src/components/stats/BudgetBar.jsx
 *
 * Single budget bar — category name, spent / cap, progress bar that turns
 * `--color-warning` when spent >= warnThreshold * cap.
 */

'use client';

import * as Icons from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import { formatAmount } from '@babi/shared/formatters';

function resolveIcon(name) {
  if (!name) return Icons.Circle;
  const pascal = name
    .split('-')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');
  return Icons[pascal] || Icons.Circle;
}

export function BudgetBar({ category, totalSpent }) {
  const { t } = useI18n();
  const cap = Number(category.monthlyCap) || 0;
  const spent = Number(category.spent) || 0;
  const warnThreshold = Number(category.warnThreshold) || 0.9;

  const pct = cap > 0 ? Math.min(100, Math.round((spent / cap) * 100)) : 0;
  const sharePct = totalSpent > 0 ? Math.round((spent / totalSpent) * 100) : 0;
  const isWarn = cap > 0 && spent / cap >= warnThreshold;
  const Icon = resolveIcon(category.icon);

  return (
    <div
      className="p-3.5 rounded-2xl border"
      style={{
        backgroundColor: 'var(--color-surface)',
        borderColor: 'var(--color-border)',
      }}
    >
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <Icon
            className="w-4 h-4 shrink-0"
            style={{ color: category.color || 'var(--color-text-muted)' }}
          />
          <span className="text-xs font-semibold truncate" style={{ color: 'var(--color-text-strong)' }}>
            {category.label}
          </span>
        </div>
        <span
          className="text-[11px] font-bold numeral shrink-0"
          style={{ color: isWarn ? 'var(--color-warning)' : 'var(--color-text-muted)' }}
        >
          {formatAmount(spent, { decimals: 0 })} / {formatAmount(cap, { decimals: 0 })} ETB ({pct}%)
        </span>
      </div>

      <div
        className="w-full h-2 rounded-full overflow-hidden"
        style={{ backgroundColor: 'var(--color-surface-2)' }}
      >
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${pct}%`,
            backgroundColor: isWarn ? 'var(--color-warning)' : 'var(--color-accent)',
          }}
        />
      </div>

      <p className="text-[10px] mt-1 text-right" style={{ color: 'var(--color-text-muted)' }}>
        {sharePct}% {t('ofMonthlySpend')}
      </p>
    </div>
  );
}