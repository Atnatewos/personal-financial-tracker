/**
 * @file apps/web/src/components/equb/EqubProgress.jsx
 *
 * Solo Equb cycle card — futuristic progress ring, week counter, payout
 * countdown, overdue badge, and actions (record payment, edit, delete, history).
 *
 * Delete now flows through the shared `DeleteEqubModal` so solo and group
 * cards offer the same archive-vs-hard-delete choice.
 */

'use client';

import { useState } from 'react';
import { Modal, Button } from '@/components/ui';
import { WalletPicker } from '@/components/transaction/WalletPicker';
import { EditEqubModal } from './EditEqubModal';
import { EqubPaymentsModal } from './EqubPaymentsModal';
import { DeleteEqubModal } from './DeleteEqubModal';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/hooks/useToast';
import { api } from '@/lib/api';
import { routes } from '@babi/shared/config';
import { formatAmount, formatDate } from '@babi/shared/formatters';
import { Pencil, Trash2, History, Clock } from 'lucide-react';

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const due = new Date(dateStr); due.setHours(0, 0, 0, 0);
  const now = new Date(); now.setHours(0, 0, 0, 0);
  return Math.round((due - now) / 86400000);
}

export function EqubProgress({ cycle, wallets, onPaid, onUpdated }) {
  const { t } = useI18n();
  const { showToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [walletId, setWalletId] = useState(cycle.wallet_id || wallets?.[0]?.id || null);
  const [busy, setBusy] = useState(false);

  const current = Number(cycle.current_week);
  const total = Number(cycle.total_weeks);
  const pct = Math.min(100, Math.round((current / total) * 100));
  const weekly = Number(cycle.weekly_amount);
  const totalValue = weekly * total;
  const isComplete = current >= total;
  const d = daysUntil(cycle.next_payout_date);
  const overdue = !isComplete && d !== null && d < 0;

  async function record() {
    if (!walletId) return;
    setBusy(true);
    try {
      const res = await api.post(`${routes.api.equb}/${cycle.id}/payments`, { walletId });
      showToast(t('equbRecorded', { week: res.data?.weekNo }));
      setModalOpen(false);
      onPaid?.();
    } catch (err) {
      showToast(err.message || t('errValidation'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div
        className="rounded-3xl p-5 space-y-4 border relative overflow-hidden"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderColor: overdue ? 'var(--color-danger)' : 'var(--color-border)',
        }}
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-30"
          style={{
            background: overdue
              ? 'radial-gradient(circle at top right, var(--color-danger), transparent 60%)'
              : 'radial-gradient(circle at top right, var(--color-accent), transparent 60%)',
          }}
        />

        <div className="relative flex items-start justify-between">
          <div>
            <p className="text-[10px] uppercase font-bold tracking-wider" style={{ color: 'var(--color-accent)' }}>
              {t('equbCycle')}
            </p>
            <h3 className="font-heading font-bold text-2xl mt-0.5" style={{ color: 'var(--color-text-strong)' }}>
              {cycle.name}
            </h3>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold numeral" style={{ color: 'var(--color-text-strong)' }}>
              {formatAmount(weekly, { decimals: 0 })} ETB
            </p>
            <p className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>{t('perWeek')}</p>
          </div>
        </div>

        <div className="relative">
          <div className="flex justify-between text-xs font-semibold mb-1.5">
            <span style={{ color: 'var(--color-text)' }}>
              {t('week')} {current} {t('of')} {total}
            </span>
            <span style={{ color: 'var(--color-accent)' }}>{pct}%</span>
          </div>
          <div className="w-full h-3 rounded-full overflow-hidden border" style={{ backgroundColor: 'var(--color-surface-2)', borderColor: 'var(--color-border)' }}>
            <div
              className="h-full transition-all duration-500"
              style={{
                width: `${pct}%`,
                background: isComplete
                  ? 'var(--color-success)'
                  : 'linear-gradient(90deg, var(--color-accent), #22d3ee)',
              }}
            />
          </div>
        </div>

        <div className="relative grid grid-cols-2 gap-2">
          <div className="rounded-xl p-2.5 border" style={{ backgroundColor: 'var(--color-surface-2)', borderColor: 'var(--color-border)' }}>
            <p className="text-[10px] uppercase" style={{ color: 'var(--color-text-muted)' }}>{t('paidSoFar')}</p>
            <p className="text-sm font-bold numeral" style={{ color: 'var(--color-text-strong)' }}>
              ETB {formatAmount(Number(cycle.total_paid || current * weekly), { decimals: 0 })}
            </p>
          </div>
          <div className="rounded-xl p-2.5 border" style={{ backgroundColor: 'var(--color-surface-2)', borderColor: 'var(--color-border)' }}>
            <p className="text-[10px] uppercase" style={{ color: 'var(--color-text-muted)' }}>{t('cycleValue')}</p>
            <p className="text-sm font-bold numeral" style={{ color: 'var(--color-text-strong)' }}>
              ETB {formatAmount(totalValue, { decimals: 0 })}
            </p>
          </div>
        </div>

        {cycle.next_payout_date ? (
          <div
            className="relative flex items-center justify-between rounded-xl p-3 border"
            style={{
              backgroundColor: overdue ? 'color-mix(in srgb, var(--color-danger) 15%, transparent)' : 'var(--color-surface-2)',
              borderColor: overdue ? 'var(--color-danger)' : 'var(--color-border)',
            }}
          >
            <div className="flex items-center gap-2">
              {overdue ? <Clock className="w-4 h-4" style={{ color: 'var(--color-danger)' }} /> : null}
              <span className="text-xs font-semibold" style={{ color: overdue ? 'var(--color-danger)' : 'var(--color-text-muted)' }}>
                {overdue
                  ? t('payoutOverdue', { days: Math.abs(d) })
                  : d === 0
                    ? t('payoutToday')
                    : d !== null && d > 0
                      ? t('payoutInDays', { days: d })
                      : t('nextPayout')}
              </span>
            </div>
            <span className="text-xs font-bold" style={{ color: 'var(--color-text-strong)' }}>
              {formatDate(cycle.next_payout_date)}
            </span>
          </div>
        ) : null}

        <div className="relative flex items-center gap-2">
          <Button type="button" onClick={() => setModalOpen(true)} disabled={isComplete} className="flex-1">
            {isComplete ? t('equbCompleted') : t('recordPayment')}
          </Button>
        </div>

        <div className="relative flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => setHistoryOpen(true)} className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg flex items-center gap-1" style={{ backgroundColor: 'var(--color-surface-2)', color: 'var(--color-text-muted)' }}>
              <History className="w-3.5 h-3.5" /> {t('history')}
            </button>
            <button type="button" onClick={() => setEditOpen(true)} className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg flex items-center gap-1" style={{ backgroundColor: 'var(--color-surface-2)', color: 'var(--color-text-muted)' }}>
              <Pencil className="w-3.5 h-3.5" /> {t('edit')}
            </button>
            <button type="button" onClick={() => setDeleteOpen(true)} className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg" style={{ backgroundColor: 'var(--color-surface-2)', color: 'var(--color-danger)' }}>
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('equbTab')}
        footer={<Button type="button" onClick={record} loading={busy} disabled={!walletId}>{t('recordPayment')}</Button>}
      >
        <div className="space-y-3">
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
            {t('week')} {current + 1} — {formatAmount(weekly, { decimals: 0 })} ETB
          </p>
          <p className="text-[11px] uppercase tracking-wider font-semibold" style={{ color: 'var(--color-text-muted)' }}>
            {t('paymentWallet')}
          </p>
          <WalletPicker wallets={wallets || []} selectedId={walletId} onSelect={setWalletId} showBalance />
        </div>
      </Modal>

      <EditEqubModal open={editOpen} cycle={cycle} wallets={wallets} onClose={() => setEditOpen(false)} onSaved={onUpdated} />
      <EqubPaymentsModal open={historyOpen} cycle={cycle} onClose={() => setHistoryOpen(false)} />
      <DeleteEqubModal
        open={deleteOpen}
        cycle={cycle}
        onClose={() => setDeleteOpen(false)}
        onDeleted={onUpdated}
      />
    </>
  );
}