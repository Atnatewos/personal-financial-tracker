/**
 * @file apps/web/src/components/transaction/EditTransactionModal.jsx
 *
 * Edit modal for an existing transaction. Reuses AmountInput, Input, Pill
 * and Button so it matches the Add screen visually. Fields are validated
 * locally (fast feedback) and re-validated server-side on PATCH. On success,
 * invalidates the cache entries the server may have changed.
 */

'use client';

import { useEffect, useState } from 'react';
import { Pill, Button, Input, AmountInput } from '@/components/ui';
import { useI18n } from '@/hooks/useI18n';
import { api } from '@/lib/api';
import * as cache from '@/lib/queryCache';
import { routes } from '@babi/shared/config';
import { appConfig } from '@babi/shared/config';
import { isPositiveAmount } from '@babi/shared/validators';

const TYPES = ['expense', 'income', 'transfer'];

/**
 * @param {{
 *   open: boolean,
 *   tx: object | null,
 *   wallets: Array,
 *   categories: Array,
 *   onClose: () => void,
 *   onSaved: (updated: object) => void,
 * }} props
 */
export function EditTransactionModal({ open, tx, wallets, categories, onClose, onSaved }) {
  const { t } = useI18n();

  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [walletId, setWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !tx) return;
    setType(tx.type);
    setAmount(String(tx.amount));
    setWalletId(String(tx.wallet_id));
    setToWalletId(tx.to_wallet_id ? String(tx.to_wallet_id) : '');
    setCategoryId(tx.category_id ? String(tx.category_id) : '');
    setNote(tx.note || '');
    setError('');
  }, [open, tx]);

  const isTransfer = type === 'transfer';
  const filteredCategories = categories.filter((c) => c.kind === type);

  function validate() {
    if (!isPositiveAmount(Number(amount))) return t('valAmountPositive');
    if (!walletId) return t('selectWallet');
    if (isTransfer) {
      if (!toWalletId) return t('selectWalletTo');
      if (toWalletId === walletId) return t('sameWalletError');
    } else {
      if (!categoryId) return t('selectCategory');
    }
    if (note.length > appConfig.limits.noteMaxLength) return t('valNoteTooLong');
    return '';
  }

  async function handleSubmit() {
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }

    const payload = {
      type,
      amount: Number(amount),
      walletId: Number(walletId),
      toWalletId: isTransfer ? Number(toWalletId) : null,
      categoryId: isTransfer ? null : Number(categoryId),
      note,
    };

    setSaving(true);
    setError('');
    try {
      const res = await api.patch(`${routes.api.transactions}/${tx.id}`, payload);
      cache.invalidate(routes.api.transactions);
      cache.invalidate(routes.api.wallets);
      cache.invalidate(routes.api.stats.monthly);
      cache.invalidate(routes.api.budgets);
      onSaved(res.data);
    } catch (err) {
      setError(err.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      style={{ backgroundColor: 'rgba(0,0,0,0.55)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl p-5 shadow-2xl space-y-4 my-8"
        style={{ backgroundColor: 'var(--color-surface)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-heading font-bold text-lg" style={{ color: 'var(--color-text-strong)' }}>
          {t('editTransaction')}
        </h3>

        {/* Type toggle */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {TYPES.map((k) => (
            <Pill key={k} active={type === k} onClick={() => setType(k)}>
              {t(`filter${k.charAt(0).toUpperCase()}${k.slice(1)}`)}
            </Pill>
          ))}
        </div>

        <AmountInput value={amount} onChange={(e) => setAmount(e.target.value)} label={t('amount')} />

        <div>
          <span
            className="block text-[11px] uppercase tracking-wider font-semibold mb-1.5"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {isTransfer ? t('fromAccount') : t('account')}
          </span>
          <select
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl outline-none text-sm"
            style={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              color: 'var(--color-text-strong)',
            }}
          >
            <option value="">{t('selectWallet')}</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </div>

        {isTransfer ? (
          <div>
            <span
              className="block text-[11px] uppercase tracking-wider font-semibold mb-1.5"
              style={{ color: 'var(--color-text-muted)' }}
            >
              {t('toAccount')}
            </span>
            <select
              value={toWalletId}
              onChange={(e) => setToWalletId(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl outline-none text-sm"
              style={{
                backgroundColor: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-text-strong)',
              }}
            >
              <option value="">{t('selectWalletTo')}</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <span
              className="block text-[11px] uppercase tracking-wider font-semibold mb-1.5"
              style={{ color: 'var(--color-text-muted)' }}
            >
              {t('category')}
            </span>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl outline-none text-sm"
              style={{
                backgroundColor: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-text-strong)',
              }}
            >
              <option value="">{t('selectCategory')}</option>
              {filteredCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <Input
          label={t('notePlaceholder').split('(')[0].trim()}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t('notePlaceholder')}
        />

        {error ? (
          <p className="text-[11px]" style={{ color: 'var(--color-danger)' }}>
            {error}
          </p>
        ) : null}

        <div className="flex gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={saving} className="flex-1">
            {t('cancel')}
          </Button>
          <Button onClick={handleSubmit} loading={saving} className="flex-1">
            {saving ? t('saving') : t('save')}
          </Button>
        </div>
      </div>
    </div>
  );
}