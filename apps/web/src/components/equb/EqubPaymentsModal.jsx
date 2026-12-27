/**
 * @file apps/web/src/components/equb/EqubPaymentsModal.jsx
 *
 * Shows the payment history for one Equb cycle — each row shows week #,
 * amount, and date. Lazy-loads /equb/:id/payments.
 */

'use client';

import { useEffect, useState } from 'react';
import { Modal, SkeletonRow, EmptyState } from '@/components/ui';
import { useI18n } from '@/hooks/useI18n';
import { api } from '@/lib/api';
import { routes } from '@babi/shared/config';
import { formatAmount, formatDate } from '@babi/shared/formatters';

export function EqubPaymentsModal({ open, cycle, onClose }) {
  const { t } = useI18n();
  const [payments, setPayments] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !cycle) return;
    setPayments(null);
    setError('');
    api.get(`${routes.api.equb}/${cycle.id}/payments`)
      .then((res) => setPayments(res.data || []))
      .catch((err) => setError(err.message || 'Failed to load payments'));
  }, [open, cycle]);

  return (
    <Modal open={open} onClose={onClose} title={`${t('paymentHistory')} — ${cycle?.name || ''}`}>
      {error ? (
        <p className="text-xs" style={{ color: 'var(--color-danger)' }}>{error}</p>
      ) : payments === null ? (
        <div className="space-y-2"><SkeletonRow /><SkeletonRow /></div>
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
                <p className="text-xs font-bold uppercase" style={{ color: 'var(--color-accent)' }}>
                  {t('week')} {p.week_no}
                </p>
                <p className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                  {formatDate(p.paid_at)}
                </p>
              </div>
              <p className="text-sm font-bold numeral" style={{ color: 'var(--color-text-strong)' }}>
                ETB {formatAmount(p.amount)}
              </p>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}