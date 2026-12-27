/**
 * @file apps/web/src/components/debt/DebtPaymentsModal.jsx
 *
 * Shows the payment history for one debt — each entry shows amount, date,
 * and note. Lazy-loads /debts/:id/payments on open.
 */

'use client';

import { useEffect, useState } from 'react';
import { Modal, SkeletonRow, EmptyState } from '@/components/ui';
import { useI18n } from '@/hooks/useI18n';
import { api } from '@/lib/api';
import { routes } from '@babi/shared/config';
import { formatAmount, formatDate } from '@babi/shared/formatters';

export function DebtPaymentsModal({ open, debt, onClose }) {
  const { t } = useI18n();
  const [payments, setPayments] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !debt) return;
    setPayments(null);
    setError('');
    api.get(`${routes.api.debts}/${debt.id}/payments`)
      .then((res) => setPayments(res.data || []))
      .catch((err) => setError(err.message || 'Failed to load payments'));
  }, [open, debt]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${t('paymentHistory')} — ${debt?.person || ''}`}
    >
      {error ? (
        <p className="text-xs" style={{ color: 'var(--color-danger)' }}>{error}</p>
      ) : payments === null ? (
        <div className="space-y-2">
          <SkeletonRow />
          <SkeletonRow />
        </div>
      ) : payments.length === 0 ? (
        <EmptyState title={t('noPaymentsYet')} />
      ) : (
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {payments.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-xl p-3 border"
              style={{ backgroundColor: 'var(--color-surface-2)', borderColor: 'var(--color-border)' }}
            >
              <div>
                <p className="text-sm font-semibold numeral" style={{ color: 'var(--color-text-strong)' }}>
                  ETB {formatAmount(p.amount)}
                </p>
                <p className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                  {formatDate(p.paid_at)} {p.note ? `• ${p.note}` : ''}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}