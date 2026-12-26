/**
 * @file apps/web/src/components/equb/EqubProgress.jsx
 *
 * Equb cycle card — shows progress bar (current_week/total_weeks), weekly
 * amount, next payout date, and a "Record payment" action that opens a wallet
 * picker for the source wallet.
 */

'use client';

import { useState } from 'react';
import { Modal, Button } from '@/components/ui';
import { WalletPicker } from '@/components/transaction/WalletPicker';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/hooks/useToast';
import { api } from '@/lib/api';
import { routes } from '@babi/shared/config';
import { formatAmount, formatDate } from '@babi/shared/formatters';

export function EqubProgress({ cycle, wallets, onPaid }) {
  const { t } = useI18n();
  const { showToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [walletId, setWalletId] = useState(cycle.wallet_id || wallets?.[0]?.id || null);
  const [busy, setBusy] = useState(false);

  const pct = Math.min(
    100,
    Math.round((Number(cycle.current_week) / Number(cycle.total_weeks)) * 100)
  );
  const estimatedTotal = Number(cycle.weekly_amount) * Number(cycle.total_weeks);
  const isComplete = Number(cycle.current_week) >= Number(cycle.total_weeks);

  async function record() {
    if (!walletId) return;
    setBusy(true);
    try {
      const res = await api.post(`${routes.api.equb}/${cycle.id}/payments`, {
        walletId,
      });
      const weekNo = res.data?.weekNo;
      showToast(t('equbRecorded', { week: weekNo }));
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
        className="rounded-3xl p-5 space-y-4 border"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div className="flex items-start justify-between">
          <div>
            <p
              className="text-[10px] uppercase font-bold tracking-wider"
              style={{ color: 'var(--color-accent)' }}
            >
              {t('equbCycle')}
            </p>
            <h3 className="font-heading font-bold text-2xl mt-0.5" style={{ color: 'var(--color-text-strong)' }}>
              {cycle.name}
            </h3>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold numeral" style={{ color: 'var(--color-text-strong)' }}>
              {formatAmount(cycle.weekly_amount, { decimals: 0 })} ETB
            </p>
            <p className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>
              {t('perWeek')}
            </p>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold mb-1.5">
            <span style={{ color: 'var(--color-text)' }}>
              {t('week')} {cycle.current_week} {t('of')} {cycle.total_weeks}
            </span>
            <span style={{ color: 'var(--color-accent)' }}>{pct}%</span>
          </div>
          <div
            className="w-full h-3 rounded-full overflow-hidden border"
            style={{ backgroundColor: 'var(--color-surface-2)', borderColor: 'var(--color-border)' }}
          >
            <div
              className="h-full transition-all duration-500"
              style={{
                width: `${pct}%`,
                background: `linear-gradient(90deg, var(--color-accent), #22d3ee)`,
              }}
            />
          </div>
        </div>

        {cycle.next_payout_date ? (
          <div
            className="flex items-center justify-between rounded-xl p-3 border"
            style={{
              backgroundColor: 'var(--color-surface-2)',
              borderColor: 'var(--color-border)',
            }}
          >
            <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
              {t('nextPayout')}
            </span>
            <span className="text-xs font-bold" style={{ color: 'var(--color-text-strong)' }}>
              {formatDate(cycle.next_payout_date)} ({t('estimate')} {formatAmount(estimatedTotal, { decimals: 0 })} ETB)
            </span>
          </div>
        ) : null}

        <Button
          type="button"
          onClick={() => setModalOpen(true)}
          disabled={isComplete}
        >
          {isComplete ? t('equbCompleted') : t('recordPayment')}
        </Button>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('equbTab')}
        footer={
          <Button type="button" onClick={record} loading={busy} disabled={!walletId}>
            {t('recordPayment')}
          </Button>
        }
      >
        <div className="space-y-3">
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
            {t('week')} {Number(cycle.current_week) + 1} — {formatAmount(cycle.weekly_amount, { decimals: 0 })} ETB
          </p>
          <p
            className="text-[11px] uppercase tracking-wider font-semibold"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {t('paymentWallet')}
          </p>
          <WalletPicker
            wallets={wallets || []}
            selectedId={walletId}
            onSelect={setWalletId}
            showBalance
          />
        </div>
      </Modal>
    </>
  );
}