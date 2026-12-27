/**
 * @file apps/web/src/components/equb/EditEqubModal.jsx
 *
 * Edit an existing Equb cycle's editable fields. Once payments have started,
 * `weeklyAmount`, `totalWeeks`, and `walletId` are locked — the service layer
 * enforces this; the UI mirrors it by disabling those inputs.
 */

'use client';

import { useEffect, useState } from 'react';
import { Modal, Button, Input } from '@/components/ui';
import { WalletPicker } from '@/components/transaction/WalletPicker';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/hooks/useToast';
import { api } from '@/lib/api';
import { appConfig, routes } from '@babi/shared/config';
import { isPositiveAmount, isNonEmptyString } from '@babi/shared/validators';

export function EditEqubModal({ open, cycle, wallets, onClose, onSaved }) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [weeklyAmount, setWeeklyAmount] = useState('');
  const [totalWeeks, setTotalWeeks] = useState('');
  const [nextPayoutDate, setNextPayoutDate] = useState('');
  const [walletId, setWalletId] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !cycle) return;
    setName(cycle.name || '');
    setWeeklyAmount(String(cycle.weekly_amount || ''));
    setTotalWeeks(String(cycle.total_weeks || ''));
    setNextPayoutDate(cycle.next_payout_date ? cycle.next_payout_date.slice(0, 10) : '');
    setWalletId(cycle.wallet_id || wallets?.[0]?.id || null);
  }, [open, cycle, wallets]);

  const locked = Number(cycle?.current_week) > 0;

  async function submit() {
    if (!isNonEmptyString(name)) { showToast(t('valRequired')); return; }
    if (!locked && !isPositiveAmount(weeklyAmount)) { showToast(t('valAmountPositive')); return; }
    setBusy(true);
    try {
      const patch = { name: name.trim().slice(0, appConfig.limits.equbNameMaxLength), nextPayoutDate: nextPayoutDate || null };
      if (!locked) {
        patch.weeklyAmount = Number(weeklyAmount);
        patch.totalWeeks = Number.parseInt(totalWeeks, 10);
        patch.walletId = walletId;
      }
      await api.patch(`${routes.api.equb}/${cycle.id}`, patch);
      showToast(t('equbUpdated'));
      onClose?.();
      onSaved?.();
    } catch (err) {
      showToast(err.message || t('errValidation'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('editEqub')}
      footer={<Button type="button" onClick={submit} loading={busy}>{t('save')}</Button>}
    >
      <div className="space-y-3">
        <Input label={t('equbName')} value={name} onChange={(e) => setName(e.target.value)} />
        {locked ? (
          <p className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
            {t('equbLockedNote')}
          </p>
        ) : (
          <>
            <Input label={t('weeklyAmount')} type="number" inputMode="decimal" value={weeklyAmount} onChange={(e) => setWeeklyAmount(e.target.value)} />
            <Input label={t('totalWeeks')} type="number" inputMode="numeric" value={totalWeeks} onChange={(e) => setTotalWeeks(e.target.value)} />
            <div>
              <p className="text-[11px] uppercase tracking-wider font-semibold mb-1.5" style={{ color: 'var(--color-text-muted)' }}>
                {t('paymentWallet')}
              </p>
              <WalletPicker wallets={wallets || []} selectedId={walletId} onSelect={setWalletId} showBalance />
            </div>
          </>
        )}
        <Input label={t('nextPayoutDate')} type="date" value={nextPayoutDate} onChange={(e) => setNextPayoutDate(e.target.value)} />
      </div>
    </Modal>
  );
}