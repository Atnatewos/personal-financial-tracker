/**
 * @file apps/web/src/app/(app)/history/_HistoryClient.jsx
 *
 * History — search, filter pills, day-grouped timeline, delete, CSV export.
 */

'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Search, Download } from 'lucide-react';
import { Pill, Skeleton, SkeletonRow, EmptyState, Modal, Button } from '@/components/ui';
import { TransactionRow } from '@/components/transaction/TransactionRow';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/hooks/useToast';
import { api } from '@/lib/api';
import { routes } from '@babi/shared/config';
import { groupByDay } from '@babi/shared/formatters';

const FILTERS = ['all', 'expense', 'income', 'transfer'];

export default function HistoryClient() {
  const { t } = useI18n();
  const { showToast } = useToast();

  const [transactions, setTransactions] = useState(null);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);

  const load = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (filter !== 'all') qs.set('type', filter);
      if (query.trim()) qs.set('q', query.trim());
      const url = `${routes.api.transactions}${qs.toString() ? `?${qs.toString()}` : ''}`;
      const res = await api.get(url);
      setTransactions(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load history');
    }
  }, [filter, query]);

  useEffect(() => {
    load();
  }, [load]);

  const loading = transactions === null;

  const groups = useMemo(() => {
    if (!transactions) return [];
    return groupByDay(
      transactions,
      (tx) => tx.occurred_at || tx.created_at,
      { todayLabel: t('today'), yesterdayLabel: t('yesterday') }
    );
  }, [transactions, t]);

  async function handleDelete(tx) {
    setPendingDelete(tx);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      await api.delete(`${routes.api.transactions}/${pendingDelete.id}`);
      showToast('Transaction deleted');
      setPendingDelete(null);
      load();
    } catch (err) {
      showToast(err.message || 'Delete failed');
      setPendingDelete(null);
    }
  }

  async function handleExport() {
    try {
      const url = `${routes.api.export.csv}`;
      // Trigger download via fetch → blob
      const res = await fetch(`/api/v1${url}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const a = document.createElement('a');
      const objectUrl = URL.createObjectURL(blob);
      a.href = objectUrl;
      a.download = `babi-financials-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objectUrl);
      showToast('CSV exported');
    } catch (err) {
      showToast(err.message || 'Export failed');
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-heading font-bold text-2xl" style={{ color: 'var(--color-text-strong)' }}>
          {t('historyTitle')}
        </h2>
        <button
          type="button"
          onClick={handleExport}
          className="text-[11px] font-semibold flex items-center gap-1.5 px-3 py-1.5 rounded-full border"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-accent)',
          }}
        >
          <Download className="w-3.5 h-3.5" />
          {t('exportCsv')}
        </button>
      </div>

      {/* Search */}
      <div
        className="flex items-center gap-2 rounded-2xl px-3.5 py-2.5 border"
        style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
      >
        <Search className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('searchPlaceholder')}
          className="w-full bg-transparent text-xs outline-none"
          style={{ color: 'var(--color-text-strong)' }}
        />
      </div>

      {/* Filter pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {FILTERS.map((f) => (
          <Pill key={f} active={filter === f} onClick={() => setFilter(f)}>
            {t(f === 'all' ? 'filterAll' : `filter${f.charAt(0).toUpperCase()}${f.slice(1)}`)}
          </Pill>
        ))}
      </div>

      {/* Timeline */}
      {loading ? (
        <div className="space-y-2.5">
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </div>
      ) : groups.length === 0 ? (
        <EmptyState title={t('noTransactions')} />
      ) : (
        <div className="space-y-5">
          {groups.map((group) => (
            <div key={group.dateKey}>
              <p
                className="text-[11px] uppercase tracking-wider font-semibold mb-2 px-1"
                style={{ color: 'var(--color-text-muted)' }}
              >
                {group.label}
              </p>
              <div className="space-y-2.5">
                {group.items.map((tx) => (
                  <TransactionRow key={tx.id} tx={tx} onDelete={handleDelete} showDate />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {error ? (
        <p className="text-xs text-center" style={{ color: 'var(--color-danger)' }}>
          {error}
        </p>
      ) : null}

      {/* Delete confirm modal */}
      <Modal
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        title={t('deleteConfirm')}
        footer={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPendingDelete(null)}
              className="flex-1 py-2.5 rounded-xl text-xs font-semibold border"
              style={{
                backgroundColor: 'var(--color-surface-2)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text)',
              }}
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--color-danger)' }}
            >
              {t('delete')}
            </button>
          </div>
        }
      >
        <p className="text-sm" style={{ color: 'var(--color-text)' }}>
          {pendingDelete?.note || pendingDelete?.category_label || pendingDelete?.type}
        </p>
      </Modal>
    </div>
  );
}