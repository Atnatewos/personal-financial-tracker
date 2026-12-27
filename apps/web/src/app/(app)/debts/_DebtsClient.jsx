/**
 * @file apps/web/src/app/(app)/debts/_DebtsClient.jsx
 *
 * Debts & Equb — tabbed screen with:
 *  - Debts tab: summary cards (Owed to me, I owe, Overdue) + filter tabs
 *    (All / Owed to me / I owe / Overdue / Settled) + Add Debt button.
 *  - Equb tab: list of active cycles (solo and group), with group cycles
 *    opening into an inline detail view.
 *
 * Hydration-safe: all screen-level computed state (totals, filter) is pure
 * from `debts`, which starts null on both server and client. The first paint
 * is identical on both sides; the switch to real data happens in useEffect.
 */

'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import { Plus } from 'lucide-react';
import { Tabs, Skeleton, SkeletonRow, EmptyState, Card, Pill } from '@/components/ui';
import { DebtRow } from '@/components/debt/DebtRow';
import { AddDebtForm } from '@/components/debt/AddDebtForm';
import { EqubProgress } from '@/components/equb/EqubProgress';
import { AddEqubForm } from '@/components/equb/AddEqubForm';
import { EqubGroupCard } from '@/components/equb/group/EqubGroupCard';
import { EqubGroupDetail } from '@/components/equb/group/EqubGroupDetail';
import { useI18n } from '@/hooks/useI18n';
import { useQuery } from '@/hooks/useQuery';
import { api } from '@/lib/api';
import * as cache from '@/lib/queryCache';
import { routes } from '@babi/shared/config';
import { formatAmount } from '@babi/shared/formatters';

const KEY_DEBTS = routes.api.debts;
const KEY_EQUP = routes.api.equb;
const KEY_WALLETS = routes.api.wallets;

const DEBT_FILTERS = ['all', 'lent', 'owed', 'overdue', 'settled'];

function isOverdue(d) {
  if (!d.due_date) return false;
  if (Number(d.remaining ?? (Number(d.amount) - Number(d.paid))) <= 0) return false;
  const due = new Date(d.due_date); due.setHours(0, 0, 0, 0);
  const now = new Date(); now.setHours(0, 0, 0, 0);
  return due < now;
}

export default function DebtsClient() {
  const { t } = useI18n();

  const [tab, setTab] = useState('debts');
  const [debtFilter, setDebtFilter] = useState('all');
  const [addDebtOpen, setAddDebtOpen] = useState(false);
  const [addEqubOpen, setAddEqubOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [openGroupId, setOpenGroupId] = useState(null);

  useEffect(() => { setMounted(true); }, []);

  const debtsQ = useQuery(KEY_DEBTS, () => api.get(KEY_DEBTS));
  const equbQ = useQuery(KEY_EQUP, () => api.get(KEY_EQUP));
  const walletsQ = useQuery(KEY_WALLETS, () => api.get(KEY_WALLETS));

  const debts = debtsQ.data;
  const equb = equbQ.data;
  const wallets = walletsQ.data || [];

  const loading = !mounted || debts === null || equb === null;
  const error = debtsQ.error || equbQ.error || walletsQ.error;

  const totals = useMemo(() => {
    if (!debts) return { owedToMe: 0, iOwe: 0, overdue: 0 };
    let owedToMe = 0, iOwe = 0, overdue = 0;
    for (const d of debts) {
      const remaining = Number(d.remaining ?? (Number(d.amount) - Number(d.paid)));
      if (d.type === 'lent') owedToMe += remaining;
      else iOwe += remaining;
      if (isOverdue(d)) overdue += remaining;
    }
    return { owedToMe, iOwe, overdue };
  }, [debts]);

  const filteredDebts = useMemo(() => {
    if (!debts) return [];
    return debts.filter((d) => {
      const remaining = Number(d.remaining ?? (Number(d.amount) - Number(d.paid)));
      switch (debtFilter) {
        case 'lent': return d.type === 'lent' && remaining > 0;
        case 'owed': return d.type === 'owed' && remaining > 0;
        case 'overdue': return isOverdue(d);
        case 'settled': return remaining <= 0;
        default: return true;
      }
    });
  }, [debts, debtFilter]);

  const onChanged = useCallback(() => {
    cache.invalidate(KEY_DEBTS);
    cache.invalidate(KEY_EQUP);
    cache.invalidate(KEY_WALLETS);
    cache.invalidate(routes.api.transactions);
    cache.invalidate(routes.api.stats.monthly);
  }, []);

  const soloCycles = equb ? equb.filter((c) => c.mode !== 'group') : [];
  const groupCycles = equb ? equb.filter((c) => c.mode === 'group') : [];
  const openGroup = openGroupId && equb ? equb.find((c) => c.id === openGroupId) : null;

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-heading font-bold text-2xl" style={{ color: 'var(--color-text-strong)' }}>
          {t('debtsTitle')}
        </h2>
        {!openGroup ? (
          <button
            type="button"
            onClick={() => (tab === 'debts' ? setAddDebtOpen(true) : setAddEqubOpen(true))}
            className="text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1"
            style={{ backgroundColor: 'var(--color-accent)', color: '#fff' }}
          >
            <Plus className="w-3.5 h-3.5" />
            {tab === 'debts' ? t('addDebt') : t('addEqub')}
          </button>
        ) : null}
      </div>

      {!openGroup ? (
        <Tabs
          items={[
            { value: 'debts', label: t('debtsTab') },
            { value: 'equb', label: t('equbTab') },
          ]}
          value={tab}
          onChange={setTab}
        />
      ) : null}

      {tab === 'debts' ? (
        <>
          {loading ? (
            <div className="grid grid-cols-3 gap-3">
              <Skeleton className="h-20" /><Skeleton className="h-20" /><Skeleton className="h-20" />
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              <Card>
                <p className="text-[10px] uppercase" style={{ color: 'var(--color-text-muted)' }}>{t('owedToMe')}</p>
                <p className="font-heading font-bold text-lg numeral mt-0.5" style={{ color: 'var(--color-success)' }}>
                  {formatAmount(totals.owedToMe, { decimals: 0 })}
                </p>
              </Card>
              <Card>
                <p className="text-[10px] uppercase" style={{ color: 'var(--color-text-muted)' }}>{t('iOwe')}</p>
                <p className="font-heading font-bold text-lg numeral mt-0.5" style={{ color: 'var(--color-warning)' }}>
                  {formatAmount(totals.iOwe, { decimals: 0 })}
                </p>
              </Card>
              <Card>
                <p className="text-[10px] uppercase" style={{ color: 'var(--color-text-muted)' }}>{t('overdue')}</p>
                <p className="font-heading font-bold text-lg numeral mt-0.5" style={{ color: totals.overdue > 0 ? 'var(--color-danger)' : 'var(--color-text-muted)' }}>
                  {formatAmount(totals.overdue, { decimals: 0 })}
                </p>
              </Card>
            </div>
          )}

          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {DEBT_FILTERS.map((f) => (
              <Pill key={f} active={debtFilter === f} onClick={() => setDebtFilter(f)}>
                {t(`debtFilter_${f}`)}
              </Pill>
            ))}
          </div>

          <div className="space-y-2.5">
            {loading ? (
              <><SkeletonRow /><SkeletonRow /></>
            ) : filteredDebts.length === 0 ? (
              <EmptyState title={t('noDebts')} hint={t('noDebtsHint')} />
            ) : (
              filteredDebts.map((d) => <DebtRow key={d.id} debt={d} onChanged={onChanged} />)
            )}
          </div>
        </>
      ) : openGroup ? (
        <EqubGroupDetail cycle={openGroup} onBack={() => setOpenGroupId(null)} onChanged={onChanged} />
      ) : (
        <div className="space-y-4">
          {loading ? (
            <Skeleton className="h-56 rounded-3xl" />
          ) : equb.length === 0 ? (
            <EmptyState title={t('noActiveCycle')} hint={t('noActiveCycleHint')} />
          ) : (
            <>
              {soloCycles.length > 0 ? (
                <div className="space-y-4">
                  {soloCycles.map((c) => (
                    <EqubProgress
                      key={c.id}
                      cycle={c}
                      wallets={wallets}
                      onPaid={onChanged}
                      onUpdated={onChanged}
                    />
                  ))}
                </div>
              ) : null}
              {groupCycles.length > 0 ? (
                <div className="space-y-3">
                  <p
                    className="text-[11px] uppercase tracking-wider font-semibold"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    {t('equbGroupCyclesHeading')}
                  </p>
                  {groupCycles.map((c) => (
                    <EqubGroupCard
                      key={c.id}
                      cycle={c}
                      onOpen={() => setOpenGroupId(c.id)}
                      onDeleted={() => {
                        if (openGroupId === c.id) setOpenGroupId(null);
                        onChanged();
                      }}
                    />
                  ))}
                </div>
              ) : null}
            </>
          )}
        </div>
      )}

      {error ? (
        <p className="text-xs text-center" style={{ color: 'var(--color-danger)' }}>
          {error.message || 'Failed to load'}
        </p>
      ) : null}

      <AddDebtForm open={addDebtOpen} onClose={() => setAddDebtOpen(false)} onCreated={onChanged} />
      <AddEqubForm
        open={addEqubOpen}
        wallets={wallets}
        onClose={() => setAddEqubOpen(false)}
        onCreated={onChanged}
      />
    </div>
  );
}