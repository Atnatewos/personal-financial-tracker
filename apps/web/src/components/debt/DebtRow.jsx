/**
 * @file apps/web/src/components/debt/DebtRow.jsx
 *
 * Single debt row — status badge (overdue / due soon), progress bar,
 * amount breakdown, and actions (edit, delete, history, pay partial,
 * mark paid).
 */

'use client';

import { useState } from 'react';
import {
  CheckCircle2, HandCoins, Pencil, Trash2, History, Clock,
} from 'lucide-react';
import { Modal, Input, Button } from '@/components/ui';
import { EditDebtModal } from './EditDebtModal';
import { DebtPaymentsModal } from './DebtPaymentsModal';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/hooks/useToast';
import { api } from '@/lib/api';
import { routes } from '@babi/shared/config';
import { formatAmount, formatDate } from '@babi/shared/formatters';
import { isPositiveAmount } from '@babi/shared/validators';

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const due = new Date(dateStr); due.setHours(0, 0, 0, 0);
  const now = new Date(); now.setHours(0, 0, 0, 0);
  return Math.round((due - now) / 86400000);
}

export function DebtRow({ debt, onChanged }) {
  const { t } = useI18n();
  const { showToast } = useToast();

  const [partialOpen, setPartialOpen] = useState(false);
  const [markOpen, setMarkOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [partialAmount, setPartialAmount] = useState('');
  const [partialNote, setPartialNote] = useState('');
  const [busy, setBusy] = useState(false);

  const amount = Number(debt.amount);
  const paid = Number(debt.paid);
  const remaining = amount - paid;
  const isSettled = remaining <= 0;
  const pct = amount > 0 ? Math.min(100, Math.round((paid / amount) * 100)) : 0;

  const typeColor = debt.type === 'lent' ? 'var(--color-success)' : 'var(--color-warning)';
  const typeLabel = debt.type === 'lent' ? t('owedToMe') : t('iOwe');

  const d = daysUntil(debt.due_date);
  const overdue = !isSettled && d !== null && d < 0;
  const dueSoon = !isSettled && d !== null && d >= 0 && d <= 3;

  async function recordPartial() {
    if (!isPositiveAmount(partialAmount)) {
      showToast(t('valAmountPositive')); return;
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

  async function deleteDebt() {
    setBusy(true);
    try {
      await api.delete(`${routes.api.debts}/${debt.id}`);
      showToast(t('debtDeleted'));
      setDeleteOpen(false);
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
        className="rounded-2xl p-4 border space-y-3"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderColor: overdue ? 'var(--color-danger)' : 'var(--color-border)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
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
              {overdue ? (
                <span
                  className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase flex items-center gap-1"
                  style={{ backgroundColor: 'var(--color-danger)', color: '#fff' }}
                >
                  <Clock className="w-3 h-3" /> {t('overdue')}
                </span>
              ) : dueSoon ? (
                <span
                  className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase"
                  style={{ backgroundColor: 'var(--color-warning)', color: '#fff' }}
                >
                  {t('dueSoon')}
                </span>
              ) : null}
            </div>
            <p className="text-[11px] mt-1" style={{ color: 'var(--color-text-muted)' }}>
              {debt.due_date ? t('dueOn', { date: formatDate(debt.due_date) }) : t('noDueDate')}
            </p>
          </div>

          <div className="text-right shrink-0">
            <p className="text-sm font-bold numeral" style={{ color: isSettled ? 'var(--color-success)' : 'var(--color-text-strong)' }}>
              ETB {formatAmount(remaining)}
            </p>
            <p className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>
              {isSettled ? t('debtSettled') : `${formatAmount(paid)} / ${formatAmount(amount)}`}
            </p>
          </div>
        </div>

        <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-surface-2)' }}>
          <div
            className="h-full transition-all duration-500"
            style={{
              width: `${pct}%`,
              background: isSettled
                ? 'var(--color-success)'
                : `linear-gradient(90deg, ${typeColor}, var(--color-accent))`,
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg flex items-center gap-1"
              style={{ backgroundColor: 'var(--color-surface-2)', color: 'var(--color-text-muted)' }}
            >
              <History className="w-3.5 h-3.5" />
              {t('history')}
            </button>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg flex items-center gap-1"
              style={{ backgroundColor: 'var(--color-surface-2)', color: 'var(--color-text-muted)' }}
            >
              <Pencil className="w-3.5 h-3.5" />
              {t('edit')}
            </button>
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg flex items-center gap-1"
              style={{ backgroundColor: 'var(--color-surface-2)', color: 'var(--color-danger)' }}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {!isSettled ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPartialOpen(true)}
                className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border"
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
                className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--color-success) 20%, transparent)',
                  color: 'var(--color-success)',
                }}
              >
                <HandCoins className="w-3.5 h-3.5" />
                {t('markPaid')}
              </button>
            </div>
          ) : (
            <span className="text-[11px] font-bold flex items-center gap-1" style={{ color: 'var(--color-success)' }}>
              <CheckCircle2 className="w-4 h-4" />
              {t('debtSettled')}
            </span>
          )}
        </div>
      </div>

      <Modal
        open={partialOpen}
        onClose={() => setPartialOpen(false)}
        title={t('partialPayment')}
        footer={<Button type="button" onClick={recordPartial} loading={busy}>{t('recordPayment')}</Button>}
      >
        <div className="space-y-3">
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
            {debt.person} — {t('remaining')}: ETB {formatAmount(remaining)}
          </p>
          <Input label={t('paymentAmount')} type="number" inputMode="decimal" value={partialAmount} onChange={(e) => setPartialAmount(e.target.value)} placeholder="0.00" />
          <Input label={t('paymentNote')} value={partialNote} onChange={(e) => setPartialNote(e.target.value)} />
        </div>
      </Modal>

      <Modal
        open={markOpen}
        onClose={() => setMarkOpen(false)}
        title={t('payRemainingConfirm')}
        footer={
          <div className="flex gap-2">
            <button type="button" onClick={() => setMarkOpen(false)} className="flex-1 py-2.5 rounded-xl text-xs font-semibold border" style={{ backgroundColor: 'var(--color-surface-2)', borderColor: 'var(--color-border)', color: 'var(--color-text)' }}>{t('cancel')}</button>
            <button type="button" onClick={markPaid} disabled={busy} className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-white" style={{ backgroundColor: 'var(--color-success)', opacity: busy ? 0.6 : 1 }}>{t('markPaid')}</button>
          </div>
        }
      >
        <p className="text-sm" style={{ color: 'var(--color-text)' }}>
          {debt.person} — ETB {formatAmount(remaining)}
        </p>
      </Modal>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={t('deleteDebtConfirm')}
        footer={
          <div className="flex gap-2">
            <button type="button" onClick={() => setDeleteOpen(false)} className="flex-1 py-2.5 rounded-xl text-xs font-semibold border" style={{ backgroundColor: 'var(--color-surface-2)', borderColor: 'var(--color-border)', color: 'var(--color-text)' }}>{t('cancel')}</button>
            <button type="button" onClick={deleteDebt} disabled={busy} className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-white" style={{ backgroundColor: 'var(--color-danger)', opacity: busy ? 0.6 : 1 }}>{t('delete')}</button>
          </div>
        }
      >
        <p className="text-sm" style={{ color: 'var(--color-text)' }}>
          {debt.person} — ETB {formatAmount(remaining)}
        </p>
      </Modal>

      <EditDebtModal open={editOpen} debt={debt} onClose={() => setEditOpen(false)} onSaved={onChanged} />
      <DebtPaymentsModal open={historyOpen} debt={debt} onClose={() => setHistoryOpen(false)} />
    </>
  );
}