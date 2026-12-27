/**
 * @file apps/web/src/app/(app)/history/_HistoryClient.jsx
 *
 * History — search, filter pills, day-grouped timeline, edit + delete,
 * CSV export. Cache-backed; deletes are optimistic.
 */

'use client';

import { useState, useMemo, useCallback } from 'react';
import { Search, Download } from 'lucide-react';
import { Pill, SkeletonRow, EmptyState, Modal } from '@/components/ui';
import { TransactionRow } from '@/components/transaction/TransactionRow';
import { EditTransactionModal } from '@/components/transaction/EditTransactionModal';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/hooks/useToast';
import { useQuery } from '@/hooks/useQuery';
import { api } from '@/lib/api';
import { routes } from '@babi/shared/config';
import { groupByDay } from '@babi/shared/formatters';

const FILTERS = ['all', 'expense', 'income', 'transfer'];
const KEY_WALLETS = routes.api.wallets;
const KEY_CATEGORIES = routes.api.categories;

export default function HistoryClient() {
  const { t } = useI18n();
  const { showToast } = useToast();

  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [editing, setEditing] = useState(null);

  // Build the exact cache key for the current filter + search state.
  const txKey = useMemo(() => {
    const qs = new URLSearchParams();
    if (filter !== 'all') qs.set('type', filter);
    if (query.trim()) qs.set('q', query.trim());
    const suffix = qs.toString();
    return `${routes.api.transactions}${suffix ? `?${suffix}` : ''}`;
  }, [filter, query]);

  const txQ = useQuery(txKey, () => api.get(txKey));
  const walletsQ = useQuery(KEY_WALLETS, () => api.get(KEY_WALLETS));
  const catsQ = useQuery(KEY_CATEGORIES, () => api.get(KEY_CATEGORIES));

  const transactions = txQ.data;
  const wallets = walletsQ.data || [];
  const categories = catsQ.data || [];

  const loading = transactions === null;
  const error = txQ.error;

  const groups = useMemo(() => {
    if (!transactions) return [];
    return groupByDay(
      transactions,
      (tx) => tx.occurred_at || tx.created_at,
      { todayLabel: t('today'), yesterdayLabel: t('yesterday') }
    );
  }, [transactions, t]);

  function handleEdit(tx) {
    setEditing(tx);
  }

  function handleSaved() {
    setEditing(null);
    showToast('Transaction updated');
  }

  function handleDelete(tx) {
    setPendingDelete(tx);
  }

  const confirmDelete = useCallback(async () => {
    if (!pendingDelete) return;
    const id = pendingDelete.id;
    setPendingDelete(null);
    try {
      await api.delete(`${routes.api.transactions}/${id}`);
      showToast('Transaction deleted');
      txQ.refetch();
    } catch (err) {
      showToast(err.message || 'Delete failed');
    }
  }, [pendingDelete, showToast, txQ]);

  async function handleExport() {
    try {
      const url = `${routes.api.export.csv}`;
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
                  <TransactionRow
                    key={tx.id}
                    tx={tx}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    showDate
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {error ? (
        <p className="text-xs text-center" style={{ color: 'var(--color-danger)' }}>
          {error.message || 'Failed to load history'}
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

      {/* Edit modal */}
      <EditTransactionModal
        open={Boolean(editing)}
        tx={editing}
        wallets={wallets}
        categories={categories}
        onClose={() => setEditing(null)}
        onSaved={handleSaved}
      />
    </div>
  );
}