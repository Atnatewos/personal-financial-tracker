/**
 * @file apps/web/src/app/(app)/add/_AddClient.jsx
 *
 * Add Transaction — type toggle, amount, category grid, wallet picker,
 * note, submit. Pre-fills `type` from ?type=… query (from quick-action links).
 * On submit, POSTs to /transactions and redirects to /home.
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Input, AmountInput, Button, Skeleton } from '@/components/ui';
import { TypeToggle } from '@/components/transaction/TypeToggle';
import { CategoryGrid } from '@/components/transaction/CategoryGrid';
import { WalletPicker } from '@/components/transaction/WalletPicker';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/hooks/useToast';
import { api } from '@/lib/api';
import { appConfig, routes } from '@babi/shared/config';
import { isPositiveAmount } from '@babi/shared/validators';

export default function AddClient() {
  const router = useRouter();
  const search = useSearchParams();
  const { t } = useI18n();
  const { showToast } = useToast();

  const initialType = search.get('type') || 'expense';
  const [type, setType] = useState(initialType);
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState(null);
  const [walletId, setWalletId] = useState(null);
  const [toWalletId, setToWalletId] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [wallets, setWallets] = useState(null);
  const [categories, setCategories] = useState(null);

  // Load wallets + categories once
  useEffect(() => {
    Promise.all([api.get(routes.api.wallets), api.get(routes.api.categories)])
      .then(([w, c]) => {
        setWallets(w.data || []);
        setCategories(c.data || []);
        if ((w.data || [])[0]) {
          setWalletId(w.data[0].id);
          setToWalletId(w.data[1]?.id || null);
        }
      })
      .catch((err) => setError(err.message || 'Failed to load form data'));
  }, []);

  // When type changes, reset category to first of the right kind
  useEffect(() => {
    if (!categories) return;
    const kind = type === 'income' ? 'income' : 'expense';
    const list = categories.filter((c) => c.kind === kind);
    setCategoryId(list[0]?.id || null);
  }, [type, categories]);

  const visibleCategories = categories
    ? categories.filter((c) => c.kind === (type === 'income' ? 'income' : 'expense'))
    : [];

  const submit = useCallback(async () => {
    setError('');
    if (!isPositiveAmount(amount)) {
      setError(t('amountInvalid'));
      return;
    }
    if (type === 'transfer') {
      if (!walletId || !toWalletId || walletId === toWalletId) {
        setError(t('sameWalletError'));
        return;
      }
    } else if (!categoryId) {
      setError(t('selectCategory'));
      return;
    }
    setBusy(true);
    try {
      const payload = {
        type,
        amount: Number(amount),
        walletId,
        toWalletId: type === 'transfer' ? toWalletId : null,
        categoryId: type === 'transfer' ? null : categoryId,
        note: note.trim().slice(0, appConfig.limits.noteMaxLength),
      };
      await api.post(routes.api.transactions, payload);
      const savedKey = type === 'income' ? 'savedIncome' : type === 'expense' ? 'savedExpense' : 'savedTransfer';
      showToast(t(savedKey));
      router.replace(routes.web.home);
    } catch (err) {
      setError(err.message || t('errValidation'));
    } finally {
      setBusy(false);
    }
  }, [type, amount, walletId, toWalletId, categoryId, note, router, t, showToast]);

  const loading = !wallets || !categories;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <h2 className="font-heading font-bold text-2xl" style={{ color: 'var(--color-text-strong)' }}>
        {t('addTransaction')}
      </h2>

      <TypeToggle value={type} onChange={setType} />

      <AmountInput
        label={t('amount')}
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        autoFocus
      />

      {type !== 'transfer' && (
        <div>
          <p
            className="text-[11px] uppercase tracking-wider font-semibold mb-2"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {t('category')}
          </p>
          {loading ? (
            <div className="grid grid-cols-4 gap-2.5">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-20" />
              ))}
            </div>
          ) : (
            <CategoryGrid
              categories={visibleCategories}
              selectedId={categoryId}
              onSelect={setCategoryId}
            />
          )}
        </div>
      )}

      <div>
        <p
          className="text-[11px] uppercase tracking-wider font-semibold mb-2"
          style={{ color: 'var(--color-text-muted)' }}
        >
          {type === 'transfer' ? t('fromAccount') : t('account')}
        </p>
        {loading ? (
          <Skeleton className="h-12" />
        ) : (
          <WalletPicker
            wallets={wallets}
            selectedId={walletId}
            onSelect={setWalletId}
            accent="var(--color-accent)"
          />
        )}
      </div>

      {type === 'transfer' && (
        <div>
          <p
            className="text-[11px] uppercase tracking-wider font-semibold mb-2"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {t('toAccount')}
          </p>
          {loading ? (
            <Skeleton className="h-12" />
          ) : (
            <WalletPicker
              wallets={wallets}
              selectedId={toWalletId}
              onSelect={setToWalletId}
              accent="var(--color-accent)"
            />
          )}
        </div>
      )}

      <Input
        label={t('notePlaceholder').split('(')[0].trim()}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={t('notePlaceholder')}
        maxLength={appConfig.limits.noteMaxLength}
      />

      {error ? (
        <p className="text-xs text-center" style={{ color: 'var(--color-danger)' }}>
          {error}
        </p>
      ) : null}

      <Button type="button" onClick={submit} loading={busy}>
        {type === 'income' ? t('saveIncome') : type === 'expense' ? t('saveExpense') : t('saveTransfer')}
      </Button>
    </div>
  );
}