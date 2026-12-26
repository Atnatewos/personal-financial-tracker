/**
 * @file apps/web/src/components/debt/DebtRow.jsx
 *
 * A single debt row — shows person, type badge, remaining, and actions:
 *   - "Pay partial" → opens modal to record a partial payment
 *   - "Mark paid"   → confirms and calls /debts/:id/mark-paid
 *   - Shows settled state when remaining is 0
 */

'use client';

import { useState } from 'react';
import { CheckCircle2, HandCoins } from 'lucide-react';
import { Modal, Input, Button } from '@/components/ui';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/hooks/useToast';
import { api } from '@/lib/api';
import { routes } from '@babi/shared/config';
import { formatAmount } from '@babi/shared/formatters';
import { isPositiveAmount } from '@babi/shared/validators';

export function DebtRow({ debt, onChanged }) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [partialOpen, setPartialOpen] = useState(false);
  const [markOpen, setMarkOpen] = useState(false);
  const [partialAmount, setPartialAmount] = useState('');
  const [partialNote, setPartialNote] = useState('');
  const [busy, setBusy] = useState(false);

  const remaining = Number(debt.amount) - Number(debt.paid);
  const isSettled = remaining <= 0;
  const typeColor =
    debt.type === 'lent' ? 'var(--color-success)' : 'var(--color-warning)';
  const typeLabel = debt.type === 'lent' ? t('owedToMe') : t('iOwe');

  async function recordPartial() {
    if (!isPositiveAmount(partialAmount)) {
      showToast(t('valAmountPositive'));
      return;
    }
    setBusy(true);
    try {
      await api.post(`${routes.api.debts}/${debt.id}/payments`, {
        amount: Number(partialAmount),
        note: partialNote.trim(),
      });
      showToast(t('paymentSaved'));
      setPartialOpen(false);
      setPartialAmount('');
      setPartialNote('');
      onChanged?.();
    } catch (err) {
      showToast(err.message || t('errValidation'));
    } finally {
      setBusy(false);
    }
  }

  async function markPaid() {
    setBusy(true);
    try {
      await api.post(`${routes.api.debts}/${debt.id}/mark-paid`);
      showToast(t('debtMarkedPaid'));
      setMarkOpen(false);
      onChanged?.();
    } catch (err) {
      showToast(err.message || t('errValidation'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div
        className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold truncate" style={{ color: 'var(--color-text-strong)' }}>
              {debt.person}
            </p>
            <span
              className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase shrink-0"
              style={{
                backgroundColor: `color-mix(in srgb, ${typeColor} 15%, transparent)`,
                color: typeColor,
              }}
            >
              {typeLabel}
            </span>
          </div>
          <p className="text-[11px] mt-0.5 numeral" style={{ color: 'var(--color-text-muted)' }}>
            {isSettled
              ? t('debtSettled')
              : `${t('remaining')}: ETB ${formatAmount(remaining)}`}
            {debt.due_date ? ` • ${debt.due_date}` : ''}
          </p>
        </div>

        {!isSettled ? (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPartialOpen(true)}
              className="text-xs font-bold px-3 py-1.5 rounded-xl border"
              style={{
                backgroundColor: 'var(--color-surface-2)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text)',
              }}
            >
              {t('payPartial')}
            </button>
            <button
              type="button"
              onClick={() => setMarkOpen(true)}
              className="text-xs font-bold px-3 py-1.5 rounded-xl border flex items-center gap-1"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--color-accent) 15%, transparent)',
                borderColor: 'color-mix(in srgb, var(--color-accent) 40%, transparent)',
                color: 'var(--color-accent)',
              }}
            >
              <HandCoins className="w-3.5 h-3.5" />
              {t('markPaid')}
            </button>
          </div>
        ) : (
          <span
            className="text-xs font-bold flex items-center gap-1 shrink-0"
            style={{ color: 'var(--color-success)' }}
          >
            <CheckCircle2 className="w-4 h-4" />
            {t('debtSettled')}
          </span>
        )}
      </div>

      <Modal
        open={partialOpen}
        onClose={() => setPartialOpen(false)}
        title={t('partialPayment')}
        footer={
          <Button type="button" onClick={recordPartial} loading={busy}>
            {t('recordPayment')}
          </Button>
        }
      >
        <div className="space-y-3">
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
            {debt.person} — {t('remaining')}: ETB {formatAmount(remaining)}
          </p>
          <Input
            label={t('paymentAmount')}
            type="number"
            inputMode="decimal"
            value={partialAmount}
            onChange={(e) => setPartialAmount(e.target.value)}
            placeholder="0.00"
          />
          <Input
            label={t('paymentNote')}
            value={partialNote}
            onChange={(e) => setPartialNote(e.target.value)}
          />
        </div>
      </Modal>

      <Modal
        open={markOpen}
        onClose={() => setMarkOpen(false)}
        title={t('payRemainingConfirm')}
        footer={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMarkOpen(false)}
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
              onClick={markPaid}
              disabled={busy}
              className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--color-success)', opacity: busy ? 0.6 : 1 }}
            >
              {t('markPaid')}
            </button>
          </div>
        }
      >
        <p className="text-sm" style={{ color: 'var(--color-text)' }}>
          {debt.person} — ETB {formatAmount(remaining)}
        </p>
      </Modal>
    </>
  );
}