/**
 * @file apps/web/src/app/(app)/stats/_StatsClient.jsx
 *
 * Analytics & Budgets — monthly net cashflow card + per-category budget bars.
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { Skeleton, EmptyState, Card } from '@/components/ui';
import { BudgetBar } from '@/components/stats/BudgetBar';
import { useI18n } from '@/hooks/useI18n';
import { api } from '@/lib/api';
import { routes } from '@babi/shared/config';
import { formatAmount } from '@babi/shared/formatters';

export default function StatsClient() {
  const { t } = useI18n();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get(routes.api.stats.monthly);
      setStats(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load stats');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const loading = stats === null;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <h2 className="font-heading font-bold text-2xl" style={{ color: 'var(--color-text-strong)' }}>
        {t('statsTitle')}
      </h2>

      {/* Net cashflow card */}
      {loading ? (
        <Skeleton className="h-40 rounded-3xl" />
      ) : (
        <Card>
          <p
            className="text-[11px] uppercase tracking-wider font-semibold mb-3"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {t('netCashflow')}
          </p>
          <div className="flex justify-between text-sm mb-2">
            <span style={{ color: 'var(--color-text)' }}>{t('inflow')}</span>
            <span className="font-bold numeral" style={{ color: 'var(--color-success)' }}>
              ETB {formatAmount(stats.inflow, { decimals: 0 })}
            </span>
          </div>
          <div className="flex justify-between text-sm mb-3">
            <span style={{ color: 'var(--color-text)' }}>{t('outflow')}</span>
            <span className="font-bold numeral" style={{ color: 'var(--color-warning)' }}>
              ETB {formatAmount(stats.outflow, { decimals: 0 })}
            </span>
          </div>
          <div
            className="pt-3 flex justify-between items-center"
            style={{ borderTop: '1px solid var(--color-border)' }}
          >
            <span className="font-semibold" style={{ color: 'var(--color-text-strong)' }}>
              {t('netSaved')}
            </span>
            <span
              className="font-heading font-bold text-xl numeral"
              style={{ color: stats.net >= 0 ? 'var(--color-accent)' : 'var(--color-warning)' }}
            >
              {stats.net >= 0 ? '+' : ''}ETB {formatAmount(stats.net, { decimals: 0 })}
            </span>
          </div>
        </Card>
      )}

      {/* Budgets */}
      <div className="space-y-3">
        <h3
          className="font-heading font-bold text-base uppercase tracking-wide"
          style={{ color: 'var(--color-text)' }}
        >
          {t('monthlyBudgets')}
        </h3>

        {loading ? (
          <>
            <Skeleton className="h-20 rounded-2xl" />
            <Skeleton className="h-20 rounded-2xl" />
            <Skeleton className="h-20 rounded-2xl" />
          </>
        ) : stats.byCategory.length === 0 ? (
          <EmptyState title={t('noStatsData')} />
        ) : (
          stats.byCategory.map((cat) => (
            <BudgetBar key={cat.categoryId} category={cat} totalSpent={stats.outflow} />
          ))
        )}
      </div>

      {error ? (
        <p className="text-xs text-center" style={{ color: 'var(--color-danger)' }}>
          {error}
        </p>
      ) : null}
    </div>
  );
}