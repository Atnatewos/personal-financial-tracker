/**
 * @file apps/web/src/app/(app)/debts/_DebtsClient.jsx
 *
 * Debts & Equb — tabbed screen:
 *   Debts tab: totals (owed to me / I owe), debt list with partial payment,
 *              Add Debt modal.
 *   Equb tab:  active cycle progress + record payment (via EqubProgress).
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { Tabs, Skeleton, SkeletonRow, EmptyState, Card } from '@/components/ui';
import { DebtRow } from '@/components/debt/DebtRow';
import { AddDebtForm } from '@/components/debt/AddDebtForm';
import { EqubProgress } from '@/components/equb/EqubProgress';
import { useI18n } from '@/hooks/useI18n';
import { api } from '@/lib/api';
import { routes } from '@babi/shared/config';
import { formatAmount } from '@babi/shared/formatters';

export default function DebtsClient() {
  const { t } = useI18n();

  const [tab, setTab] = useState('debts');
  const [debts, setDebts] = useState(null);
  const [equb, setEqub] = useState(null);
  const [wallets, setWallets] = useState([]);
  const [addOpen, setAddOpen] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [d, e, w] = await Promise.all([
        api.get(routes.api.debts),
        api.get(routes.api.equb),
        api.get(routes.api.wallets),
      ]);
      setDebts(d.data || []);
      setEqub(e.data || []);
      setWallets(w.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const loading = debts === null || equb === null;

  const owedToMe = debts
    ? debts
        .filter((d) => d.type === 'lent')
        .reduce((s, d) => s + (Number(d.amount) - Number(d.paid)), 0)
    : 0;
  const iOwe = debts
    ? debts
        .filter((d) => d.type === 'owed')
        .reduce((s, d) => s + (Number(d.amount) - Number(d.paid)), 0)
    : 0;

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-heading font-bold text-2xl" style={{ color: 'var(--color-text-strong)' }}>
          {t('debtsTitle')}
        </h2>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1"
          style={{ backgroundColor: 'var(--color-accent)', color: '#fff' }}
        >
          <Plus className="w-3.5 h-3.5" />
          {t('addDebt')}
        </button>
      </div>

      <Tabs
        items={[
          { value: 'debts', label: t('debtsTab') },
          { value: 'equb', label: t('equbTab') },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'debts' ? (
        <>
          {loading ? (
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Card>
                <p className="text-[10px] uppercase" style={{ color: 'var(--color-text-muted)' }}>
                  {t('owedToMe')}
                </p>
                <p className="font-heading font-bold text-xl numeral mt-0.5" style={{ color: 'var(--color-success)' }}>
                  ETB {formatAmount(owedToMe, { decimals: 0 })}
                </p>
              </Card>
              <Card>
                <p className="text-[10px] uppercase" style={{ color: 'var(--color-text-muted)' }}>
                  {t('iOwe')}
                </p>
                <p className="font-heading font-bold text-xl numeral mt-0.5" style={{ color: 'var(--color-warning)' }}>
                  ETB {formatAmount(iOwe, { decimals: 0 })}
                </p>
              </Card>
            </div>
          )}

          <div className="space-y-2.5">
            {loading ? (
              <>
                <SkeletonRow />
                <SkeletonRow />
              </>
            ) : debts.length === 0 ? (
              <EmptyState title={t('noDebts')} hint={t('noDebtsHint')} />
            ) : (
              debts.map((d) => <DebtRow key={d.id} debt={d} onChanged={load} />)
            )}
          </div>
        </>
      ) : (
        <div className="space-y-4">
          {loading ? (
            <Skeleton className="h-56 rounded-3xl" />
          ) : equb.length === 0 ? (
            <EmptyState title={t('noActiveCycle')} />
          ) : (
            equb.map((c) => (
              <EqubProgress key={c.id} cycle={c} wallets={wallets} onPaid={load} />
            ))
          )}
        </div>
      )}

      {error ? (
        <p className="text-xs text-center" style={{ color: 'var(--color-danger)' }}>
          {error}
        </p>
      ) : null}

      <AddDebtForm open={addOpen} onClose={() => setAddOpen(false)} onCreated={load} />
    </div>
  );
}