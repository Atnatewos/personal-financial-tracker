/**
 * @file apps/web/src/components/equb/AddEqubForm.jsx
 *
 * Create a new Equb cycle — mode picker (Solo / Group), name, weekly amount,
 * total weeks, next payout date, wallet. For group mode, extra fields appear
 * for admin role and payout-to-wallet behavior.
 *
 * Wallet resolution: `wallets` may arrive as `[]` on the very first render
 * (before `useQuery` resolves). We resolve the effective wallet at submit
 * time — falling back to `wallets[0].id` if the user hasn't touched the
 * picker — so the payload always carries a valid walletId.
 */

'use client';

import { useState, useEffect } from 'react';
import { Modal, Button, Input, Tabs } from '@/components/ui';
import { WalletPicker } from '@/components/transaction/WalletPicker';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/hooks/useToast';
import { api } from '@/lib/api';
import { appConfig, routes } from '@babi/shared/config';
import { isPositiveAmount, isNonEmptyString } from '@babi/shared/validators';

export function AddEqubForm({ open, wallets, onClose, onCreated }) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [mode, setMode] = useState('solo');
  const [name, setName] = useState('Weekly Equb');
  const [weeklyAmount, setWeeklyAmount] = useState('');
  const [totalWeeks, setTotalWeeks] = useState('');
  const [nextPayoutDate, setNextPayoutDate] = useState('');
  const [walletId, setWalletId] = useState(null);
  const [adminRole, setAdminRole] = useState('both');
  const [payoutCreatesIncome, setPayoutCreatesIncome] = useState(false);
  const [payoutWalletId, setPayoutWalletId] = useState(null);
  const [busy, setBusy] = useState(false);

  // Seed wallet selections once wallets arrive — but only if the user hasn't
  // already picked one. Prevents the null-initializer race where the first
  // render has wallets=[].
  useEffect(() => {
    if (!wallets || wallets.length === 0) return;
    if (walletId === null) setWalletId(wallets[0].id);
    if (payoutWalletId === null) setPayoutWalletId(wallets[0].id);
  }, [wallets, walletId, payoutWalletId]);

  /**
   * Resolve the effective wallet at submit time. Prefers the user's pick,
   * falls back to the first wallet so the payload is never null.
   */
  function resolveWallet(selected) {
    if (selected !== null && selected !== undefined) return selected;
    if (wallets && wallets.length > 0) return wallets[0].id;
    return null;
  }

  async function submit() {
    if (!isNonEmptyString(name)) { showToast(t('valRequired')); return; }
    if (!isPositiveAmount(weeklyAmount)) { showToast(t('valAmountPositive')); return; }
    const w = Number.parseInt(totalWeeks, 10);
    if (!Number.isInteger(w) || w <= 0) { showToast(t('valRequired')); return; }

    const effectiveWalletId = resolveWallet(walletId);
    if (mode === 'solo' && !effectiveWalletId) {
      showToast(t('selectWallet'));
      return;
    }

    setBusy(true);
    try {
      const payload = {
        name: name.trim().slice(0, appConfig.limits.equbNameMaxLength),
        weeklyAmount: Number(weeklyAmount),
        totalWeeks: w,
        nextPayoutDate: nextPayoutDate || null,
        walletId: effectiveWalletId,
        mode,
      };
      if (mode === 'group') {
        payload.adminRole = adminRole;
        payload.payoutCreatesIncome = payoutCreatesIncome;
        payload.payoutWalletId = payoutCreatesIncome ? resolveWallet(payoutWalletId) : null;
      }
      await api.post(routes.api.equb, payload);
      showToast(t(mode === 'group' ? 'equbGroupSaved' : 'equbSaved'));
      setName('Weekly Equb');
      setWeeklyAmount('');
      setTotalWeeks('');
      setNextPayoutDate('');
      onClose?.();
      onCreated?.();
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
      title={t('addEqub')}
      footer={<Button type="button" onClick={submit} loading={busy}>{t('save')}</Button>}
    >
      <div className="space-y-3">
        <Tabs
          items={[
            { value: 'solo', label: t('modeSolo') },
            { value: 'group', label: t('modeGroup') },
          ]}
          value={mode}
          onChange={setMode}
        />
        <Input label={t('equbName')} value={name} onChange={(e) => setName(e.target.value)} maxLength={appConfig.limits.equbNameMaxLength} />
        <Input label={t('weeklyAmount')} type="number" inputMode="decimal" value={weeklyAmount} onChange={(e) => setWeeklyAmount(e.target.value)} placeholder="1000.00" />
        <Input label={t('totalWeeks')} type="number" inputMode="numeric" value={totalWeeks} onChange={(e) => setTotalWeeks(e.target.value)} placeholder="20" />
        <Input label={t('nextPayoutDate')} type="date" value={nextPayoutDate} onChange={(e) => setNextPayoutDate(e.target.value)} />

        {mode === 'solo' ? (
          <div>
            <p className="text-[11px] uppercase tracking-wider font-semibold mb-1.5" style={{ color: 'var(--color-text-muted)' }}>
              {t('paymentWallet')}
            </p>
            <WalletPicker wallets={wallets || []} selectedId={walletId} onSelect={setWalletId} showBalance />
          </div>
        ) : (
          <>
            <Tabs
              items={[
                { value: 'admin', label: t('roleAdmin') },
                { value: 'participant', label: t('roleParticipant') },
                { value: 'both', label: t('roleBoth') },
              ]}
              value={adminRole}
              onChange={setAdminRole}
            />
            <label className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-text)' }}>
              <input
                type="checkbox"
                checked={payoutCreatesIncome}
                onChange={(e) => setPayoutCreatesIncome(e.target.checked)}
              />
              {t('payoutCreatesIncomeLabel')}
            </label>
            {payoutCreatesIncome ? (
              <div>
                <p className="text-[11px] uppercase tracking-wider font-semibold mb-1.5" style={{ color: 'var(--color-text-muted)' }}>
                  {t('payoutWallet')}
                </p>
                <WalletPicker wallets={wallets || []} selectedId={payoutWalletId} onSelect={setPayoutWalletId} showBalance />
              </div>
            ) : null}
          </>
        )}
      </div>
    </Modal>
  );
}