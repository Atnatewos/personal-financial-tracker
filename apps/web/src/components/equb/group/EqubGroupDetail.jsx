/**
 * @file apps/web/src/components/equb/group/EqubGroupDetail.jsx
 *
 * Full-page detail view for one group cycle:
 *   - Header (name, week counter, weekly amount, delete button)
 *   - Payout banner for current week (who gets it + "Record payout" button)
 *   - Member list (inline CRUD)
 *   - Member × week payment grid
 *   - Payout history
 *
 * Deleting from here uses the shared `DeleteEqubModal` — on confirm, we call
 * `onBack()` to close the detail view, then `onChanged()` to refresh the list.
 */

'use client';

import { useEffect, useState, useMemo } from 'react';
import { ArrowLeft, UserCircle2, Trophy, Trash2 } from 'lucide-react';
import { Skeleton, SkeletonRow, Card, EmptyState, Button } from '@/components/ui';
import { MemberList } from './MemberList';
import { MemberPaymentGrid } from './MemberPaymentGrid';
import { PayoutModal } from './PayoutModal';
import { DeleteEqubModal } from '@/components/equb/DeleteEqubModal';
import { useI18n } from '@/hooks/useI18n';
import { api } from '@/lib/api';
import { routes } from '@babi/shared/config';
import { formatAmount, formatDate } from '@babi/shared/formatters';

export function EqubGroupDetail({ cycle, onBack, onChanged }) {
  const { t } = useI18n();
  const [members, setMembers] = useState(null);
  const [payments, setPayments] = useState(null);
  const [payouts, setPayouts] = useState(null);
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const load = async () => {
    try {
      const [m, p, pay] = await Promise.all([
        api.get(`${routes.api.equb}/${cycle.id}/members`),
        api.get(`${routes.api.equb}/${cycle.id}/member-payments`),
        api.get(`${routes.api.equb}/${cycle.id}/payouts`),
      ]);
      setMembers(m.data || []);
      setPayments(p.data || []);
      setPayouts(pay.data || []);
    } catch {
      setMembers([]);
      setPayments([]);
      setPayouts([]);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cycle.id]);

  const loading = members === null || payments === null || payouts === null;

  const currentWeek = Number(cycle.current_week) + 1;
  const totalWeeks = Number(cycle.total_weeks);
  const isComplete = currentWeek > totalWeeks;

  const scheduledMember = useMemo(() => {
    if (!members) return null;
    return members.find((m) => Number(m.payout_week) === currentWeek) || null;
  }, [members, currentWeek]);

  async function handlePayoutDone() {
    await load();
    onChanged?.();
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="p-2 rounded-full"
          style={{ backgroundColor: 'var(--color-surface)', color: 'var(--color-text)' }}
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] uppercase font-bold" style={{ color: 'var(--color-accent)' }}>
            {t('equbGroupCycle')}
          </p>
          <h2 className="font-heading font-bold text-xl truncate" style={{ color: 'var(--color-text-strong)' }}>
            {cycle.name}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setDeleteOpen(true)}
          className="p-2 rounded-full"
          style={{ backgroundColor: 'var(--color-surface-2)', color: 'var(--color-danger)' }}
          aria-label={t('delete')}
        >
          <Trash2 className="w-4 h-4" />
        </button>
        <div className="text-right">
          <p className="text-sm font-bold numeral" style={{ color: 'var(--color-text-strong)' }}>
            {formatAmount(cycle.weekly_amount, { decimals: 0 })} ETB
          </p>
          <p className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>{t('perWeek')}</p>
        </div>
      </div>

      {/* Payout banner */}
      {!isComplete && scheduledMember ? (
        <Card>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] uppercase font-bold" style={{ color: 'var(--color-accent)' }}>
                {t('week')} {currentWeek} {t('of')} {totalWeeks}
              </p>
              <p className="text-sm font-bold truncate" style={{ color: 'var(--color-text-strong)' }}>
                <Trophy className="inline w-4 h-4 mr-1" style={{ color: 'var(--color-warning)' }} />
                {scheduledMember.name} {t('receivesPayout')}
              </p>
              <p className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                {formatAmount(Number(cycle.weekly_amount) * totalWeeks, { decimals: 0 })} ETB
              </p>
            </div>
            <Button type="button" onClick={() => setPayoutOpen(true)}>
              {t('recordPayout')}
            </Button>
          </div>
        </Card>
      ) : isComplete ? (
        <Card>
          <p className="text-sm font-bold text-center" style={{ color: 'var(--color-success)' }}>
            {t('equbCompleted')}
          </p>
        </Card>
      ) : (
        <Card>
          <p className="text-xs text-center" style={{ color: 'var(--color-text-muted)' }}>
            {t('noMemberScheduled', { week: currentWeek })}
          </p>
        </Card>
      )}

      {/* Members */}
      <div className="space-y-2">
        <h3 className="text-sm font-heading font-bold uppercase tracking-wide" style={{ color: 'var(--color-text)' }}>
          <UserCircle2 className="inline w-4 h-4 mr-1" /> {t('membersLabel')}
        </h3>
        {loading ? (
          <><SkeletonRow /><SkeletonRow /></>
        ) : (
          <MemberList cycle={cycle} members={members} onChanged={async () => { await load(); onChanged?.(); }} />
        )}
      </div>

      {/* Payment grid */}
      <div className="space-y-2">
        <h3 className="text-sm font-heading font-bold uppercase tracking-wide" style={{ color: 'var(--color-text)' }}>
          {t('paymentGrid')}
        </h3>
        {loading ? (
          <Skeleton className="h-40 rounded-2xl" />
        ) : members.length === 0 ? (
          <EmptyState title={t('addMembersFirst')} />
        ) : (
          <MemberPaymentGrid
            cycle={cycle}
            members={members}
            payments={payments}
            onChanged={async () => { await load(); onChanged?.(); }}
          />
        )}
      </div>

      {/* Payout history */}
      <div className="space-y-2">
        <h3 className="text-sm font-heading font-bold uppercase tracking-wide" style={{ color: 'var(--color-text)' }}>
          {t('payoutHistory')}
        </h3>
        {loading ? (
          <SkeletonRow />
        ) : payouts.length === 0 ? (
          <EmptyState title={t('noPayoutsYet')} />
        ) : (
          <div className="space-y-2">
            {payouts.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl p-3 border"
                style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
              >
                <div>
                  <p className="text-sm font-bold" style={{ color: 'var(--color-text-strong)' }}>
                    {p.member_name}
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                    {t('week')} {p.week_no} • {formatDate(p.received_at)}
                  </p>
                </div>
                <p className="text-sm font-bold numeral" style={{ color: 'var(--color-success)' }}>
                  ETB {formatAmount(p.amount, { decimals: 0 })}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <PayoutModal
        open={payoutOpen}
        cycle={cycle}
        member={scheduledMember}
        onClose={() => setPayoutOpen(false)}
        onDone={handlePayoutDone}
      />
      <DeleteEqubModal
        open={deleteOpen}
        cycle={cycle}
        onClose={() => setDeleteOpen(false)}
        onDeleted={() => {
          onBack?.();
          onChanged?.();
        }}
      />
    </div>
  );
}