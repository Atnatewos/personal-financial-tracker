/**
 * @file apps/web/src/components/transaction/TransactionRow.jsx
 *
 * Transaction row — icon by type, note/label, meta line, amount.
 * Used by Home (recent) and History (timeline). Optional `onEdit` / `onDelete`
 * add action buttons. All strings/labels come from the API response.
 */

'use client';

import { ArrowDownLeft, ArrowUpRight, Repeat, Pencil, Trash2 } from 'lucide-react';
import { formatSigned, formatTime } from '@babi/shared/formatters';

const TYPE_ICON = {
  income: ArrowDownLeft,
  expense: ArrowUpRight,
  transfer: Repeat,
};

const TYPE_COLOR = {
  income: 'var(--color-success)',
  expense: 'var(--color-warning)',
  transfer: 'var(--color-accent)',
};

export function TransactionRow({ tx, onEdit, onDelete, showDate = false }) {
  const Icon = TYPE_ICON[tx.type] || Repeat;
  const color = TYPE_COLOR[tx.type] || 'var(--color-text-muted)';
  const signed = tx.type === 'transfer' ? '' : tx.type === 'income' ? '+' : '-';

  return (
    <div
      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border"
      style={{
        backgroundColor: 'var(--color-surface)',
        borderColor: 'var(--color-border)',
      }}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: `color-mix(in srgb, ${color} 15%, transparent)`, color }}
        >
          <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate" style={{ color: 'var(--color-text-strong)' }}>
            {tx.note || tx.category_label || tx.category || tx.type}
          </p>
          <p className="text-[11px] truncate" style={{ color: 'var(--color-text-muted)' }}>
            {tx.category_label || tx.category || 'Transfer'} • {tx.wallet_name || '—'}
            {showDate && tx.occurred_at ? ` • ${formatTime(tx.occurred_at)}` : ''}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <p className="text-sm font-bold numeral" style={{ color }}>
          {signed}
          {formatSigned(tx.amount).replace(/^[+-]/, '')}
        </p>
        {onEdit ? (
          <button
            type="button"
            onClick={() => onEdit(tx)}
            aria-label="Edit"
            className="p-1.5 rounded-lg transition-colors"
            style={{
              backgroundColor: 'var(--color-surface-2)',
              color: 'var(--color-text-muted)',
            }}
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        ) : null}
        {onDelete ? (
          <button
            type="button"
            onClick={() => onDelete(tx)}
            aria-label="Delete"
            className="p-1.5 rounded-lg transition-colors"
            style={{
              backgroundColor: 'var(--color-surface-2)',
              color: 'var(--color-text-muted)',
            }}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}