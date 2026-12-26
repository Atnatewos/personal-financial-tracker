/**
 * @file apps/web/src/app/(app)/home/_HomeClient.jsx
 *
 * Home dashboard — total balance, wallet breakdown, quick actions, "due this
 * week" recurring-bills strip, monthly snapshot, recent 5 transactions.
 * Skeleton-loaded throughout.
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Plus, Minus, ArrowLeftRight, ChevronRight, CalendarClock } from 'lucide-react';
import { Card, Skeleton, SkeletonRow, EmptyState } from '@/components/ui';
import { TransactionRow } from '@/components/transaction/TransactionRow';
import { useI18n } from '@/hooks/useI18n';
import { api } from '@/lib/api';
import { routes } from '@babi/shared/config';
import { formatAmount, formatDate } from '@babi/shared/formatters';

/**
 * Compute a friendly "due" label — "Due today", "Due in 3d", "Overdue by 2d".
 * Uses the recurring-bills i18n keys.
 */
function dueLabel(dateStr, t) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const due = new Date(dateStr);
  const diffDays = Math.round((due - today) / 86400000);
  if (diffDays === 0) return t('dueToday');
  if (diffDays > 0) return t('dueInDays', { days: diffDays });
  return t('overdueByDays', { days: Math.abs(diffDays) });
}

export default function HomeClient() {
  const { t } = useI18n();
  const router = useRouter();

  const [wallets, setWallets] = useState(null);
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState(null);
  const [bills, setBills] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [w, s, tx, b] = await Promise.all([
        api.get(routes.api.wallets),
        api.get(routes.api.stats.monthly),
        api.get(`${routes.api.transactions}?limit=5`),
        api.get(`${routes.api.recurringBills}?days=7`),
      ]);
      setWallets(w.data || []);
      setStats(s.data);
      setRecent(tx.data || []);
      setBills(b.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const loading = wallets === null || stats === null || recent === null || bills === null;
  const totalBalance = wallets ? wallets.reduce((s, w) => s + Number(w.balance), 0) : 0;

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      {/* Balance card */}
      {loading ? (
        <div
          className="p-5 rounded-3xl border animate-pulse"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
          }}
        >
          <Skeleton className="h-3 w-32 mb-3" />
          <Skeleton className="h-12 w-64 mb-4" />
          <div className="grid grid-cols-3 gap-2">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        </div>
      ) : (
        <div
          className="relative overflow-hidden rounded-3xl p-5"
          style={{
            background: `linear-gradient(135deg, var(--color-surface) 0%, var(--color-surface-2) 100%)`,
            border: '1px solid var(--color-border)',
          }}
        >
          <p className="text-xs uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
            {t('totalBalance')}
          </p>
          <h2 className="font-heading font-bold text-4xl mt-1 numeral" style={{ color: 'var(--color-text-strong)' }}>
            <span className="text-lg mr-1.5" style={{ color: 'var(--color-accent)' }}>ETB</span>
            {formatAmount(totalBalance)}
          </h2>
          <div
            className="grid grid-cols-3 gap-2 mt-4 pt-3.5"
            style={{ borderTop: '1px solid var(--color-border)' }}
          >
            {wallets.slice(0, 3).map((w) => (
              <div
                key={w.id}
                className="rounded-xl p-2"
                style={{ backgroundColor: 'var(--color-surface-2)', border: '1px solid var(--color-border)' }}
              >
                <p className="text-[10px] truncate" style={{ color: 'var(--color-text-muted)' }}>{w.name}</p>
                <p className="text-xs font-semibold mt-0.5 numeral" style={{ color: 'var(--color-text-strong)' }}>
                  {formatAmount(w.balance, { decimals: 0 })}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick actions */}
      <div className="grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => router.push(`${routes.web.add}?type=income`)}
          className="flex flex-col items-center justify-center gap-1.5 py-3.5 px-2 rounded-2xl transition-transform active:scale-95"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--color-success) 15%, transparent)',
            border: '1px solid color-mix(in srgb, var(--color-success) 30%, transparent)',
            color: 'var(--color-success)',
          }}
        >
          <Plus className="w-5 h-5" />
          <span className="text-xs font-semibold">{t('income')}</span>
        </button>
        <button
          type="button"
          onClick={() => router.push(`${routes.web.add}?type=expense`)}
          className="flex flex-col items-center justify-center gap-1.5 py-3.5 px-2 rounded-2xl transition-transform active:scale-95"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--color-warning) 20%, transparent)',
            border: '1px solid color-mix(in srgb, var(--color-warning) 40%, transparent)',
            color: 'var(--color-warning)',
          }}
        >
          <Minus className="w-5 h-5" />
          <span className="text-xs font-semibold">{t('expense')}</span>
        </button>
        <button
          type="button"
          onClick={() => router.push(`${routes.web.add}?type=transfer`)}
          className="flex flex-col items-center justify-center gap-1.5 py-3.5 px-2 rounded-2xl transition-transform active:scale-95"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--color-accent) 15%, transparent)',
            border: '1px solid color-mix(in srgb, var(--color-accent) 30%, transparent)',
            color: 'var(--color-accent)',
          }}
        >
          <ArrowLeftRight className="w-5 h-5" />
          <span className="text-xs font-semibold">{t('transfer')}</span>
        </button>
      </div>

      {/* Due this week — recurring bills strip */}
      {bills && bills.length > 0 ? (
        <div
          className="rounded-2xl p-3.5 border"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
          }}
        >
          <div className="flex items-center gap-2 mb-2.5">
            <CalendarClock className="w-4 h-4" style={{ color: 'var(--color-warning)' }} />
            <p
              className="text-[11px] uppercase tracking-wider font-semibold"
              style={{ color: 'var(--color-warning)' }}
            >
              {t('dueThisWeek')}
            </p>
          </div>
          <div className="space-y-2">
            {bills.map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: 'var(--color-text-strong)' }}>
                    {b.name}
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                    {dueLabel(b.next_due_date, t)} • {formatDate(b.next_due_date)}
                  </p>
                </div>
                <p className="text-sm font-bold numeral shrink-0" style={{ color: 'var(--color-warning)' }}>
                  ETB {formatAmount(b.amount, { decimals: 0 })}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Monthly snapshot */}
      {loading ? (
        <Skeleton className="h-14 rounded-2xl" />
      ) : (
        <div
          className="flex items-center justify-between rounded-2xl px-4 py-3"
          style={{
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
          }}
        >
          <div>
            <p className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
              {t('inflow')}
            </p>
            <p className="text-sm font-bold numeral" style={{ color: 'var(--color-success)' }}>
              +{formatAmount(stats.inflow, { decimals: 0 })}
            </p>
          </div>
          <div className="h-7 w-px" style={{ backgroundColor: 'var(--color-border)' }} />
          <div>
            <p className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
              {t('outflow')}
            </p>
            <p className="text-sm font-bold numeral" style={{ color: 'var(--color-warning)' }}>
              -{formatAmount(stats.outflow, { decimals: 0 })}
            </p>
          </div>
          <div className="h-7 w-px" style={{ backgroundColor: 'var(--color-border)' }} />
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
              {t('netSaved')}
            </p>
            <p
              className="text-sm font-bold numeral"
              style={{ color: stats.net >= 0 ? 'var(--color-accent)' : 'var(--color-warning)' }}
            >
              {stats.net >= 0 ? '+' : ''}
              {formatAmount(stats.net, { decimals: 0 })}
            </p>
          </div>
        </div>
      )}

      {/* Recent transactions */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3
            className="font-heading font-bold text-base uppercase tracking-wide"
            style={{ color: 'var(--color-text)' }}
          >
            {t('recentTransactions')}
          </h3>
          <Link
            href={routes.web.history}
            className="text-xs font-semibold flex items-center gap-1"
            style={{ color: 'var(--color-accent)' }}
          >
            {t('seeAll')} <ChevronRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="space-y-2.5">
          {loading ? (
            <>
              <SkeletonRow />
              <SkeletonRow />
              <SkeletonRow />
            </>
          ) : recent.length === 0 ? (
            <EmptyState title={t('noTransactions')} />
          ) : (
            recent.map((tx) => <TransactionRow key={tx.id} tx={tx} />)
          )}
        </div>
      </div>

      {error ? (
        <p className="text-xs text-center" style={{ color: 'var(--color-danger)' }}>
          {error}
        </p>
      ) : null}
    </div>
  );
}