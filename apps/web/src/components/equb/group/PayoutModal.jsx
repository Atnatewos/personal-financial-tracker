/**
 * @file apps/web/src/components/equb/group/PayoutModal.jsx
 *
 * Records the payout for the current week — confirms the member who is
 * scheduled to receive, the amount (weekly × total), and an optional note.
 * If the cycle has `payout_creates_income` and `payout_wallet_id` set,
 * the backend will create an income transaction automatically.
 */

'use client';

import { useState } from 'react';
import { Modal, Button, Input } from '@/components/ui';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/hooks/useToast';
import { api } from '@/lib/api';
import { routes } from '@babi/shared/config';
import { formatAmount } from '@babi/shared/formatters';

export function PayoutModal({ open, cycle, member, onClose, onDone }) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const amount = Number(cycle.weekly_amount) * Number(cycle.total_weeks);

  async function submit() {
    setBusy(true);
    try {
      await api.post(`${routes.api.equb}/${cycle.id}/payouts`, {
        weekNo: Number(cycle.current_week) + 1,
        memberId: member.id,
        amount,
        note: note.trim(),
      });
      showToast(t('payoutRecorded'));
      setNote('');
      onClose?.();
      onDone?.();
    } catch (err) {
      showToast(err.message || t('errValidation'));
    } finally {
      setBusy(false);
    }
  }

  if (!member) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('recordPayout')}
      footer={<Button type="button" onClick={submit} loading={busy}>{t('confirmPayout')}</Button>}
    >
      <div className="space-y-3">
        <p className="text-sm" style={{ color: 'var(--color-text-strong)' }}>
          {t('payoutTo', { name: member.name })}
        </p>
        <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
          {t('week')} {Number(cycle.current_week) + 1} — ETB {formatAmount(amount, { decimals: 0 })}
        </p>
        {cycle.payout_creates_income ? (
          <p className="text-[11px]" style={{ color: 'var(--color-success)' }}>
            {t('payoutWillCreateIncome')}
          </p>
        ) : null}
        <Input label={t('paymentNote')} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
    </Modal>
  );
}