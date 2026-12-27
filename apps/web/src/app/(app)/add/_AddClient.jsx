/**
 * @file apps/web/src/app/(app)/add/_AddClient.jsx
 *
 * Add Transaction — type toggle, amount, category grid, wallet picker,
 * note, submit. Wallet + category lists come from the cache (already warm
 * after Home), so the form paints instantly. On submit, invalidates every
 * cache key the new transaction touches before navigating home.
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
import { useQuery } from '@/hooks/useQuery';
import { api } from '@/lib/api';
import * as cache from '@/lib/queryCache';
import { appConfig, routes } from '@babi/shared/config';
import { isPositiveAmount } from '@babi/shared/validators';

const KEY_WALLETS = routes.api.wallets;
const KEY_CATEGORIES = routes.api.categories;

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

  const walletsQ = useQuery(KEY_WALLETS, () => api.get(KEY_WALLETS));
  const catsQ = useQuery(KEY_CATEGORIES, () => api.get(KEY_CATEGORIES));

  const wallets = walletsQ.data;
  const categories = catsQ.data;
  const loadError = walletsQ.error || catsQ.error;

  // Seed the default wallet + destination once the lists arrive.
  useEffect(() => {
    if (!wallets) return;
    if (walletId === null && wallets[0]) setWalletId(wallets[0].id);
    if (toWalletId === null && wallets[1]) setToWalletId(wallets[1].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wallets]);

  // Reset category to the first of the right kind whenever the type changes.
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

      // The new transaction touches every screen that reads transactions,
      // wallets, stats, or budgets — invalidate all of them once.
      cache.invalidate(routes.api.transactions);
      cache.invalidate(routes.api.wallets);
      cache.invalidate(routes.api.stats.monthly);
      cache.invalidate(routes.api.budgets);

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

      {error || loadError ? (
        <p className="text-xs text-center" style={{ color: 'var(--color-danger)' }}>
          {error || loadError.message || 'Failed to load form data'}
        </p>
      ) : null}

      <Button type="button" onClick={submit} loading={busy}>
        {type === 'income' ? t('saveIncome') : type === 'expense' ? t('saveExpense') : t('saveTransfer')}
      </Button>
    </div>
  );
}