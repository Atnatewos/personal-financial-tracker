/**
 * @file apps/web/src/components/equb/group/EqubGroupCard.jsx
 *
 * Overview card for one group-mode Equb cycle. Shows members count, current
 * week, payout countdown, a delete action, and an "Open group" call-to-action.
 *
 * Delete uses the shared `DeleteEqubModal` so the UX matches solo cards.
 */

'use client';

import { useState } from 'react';
import { Users, ChevronRight, Trash2 } from 'lucide-react';
import { DeleteEqubModal } from '@/components/equb/DeleteEqubModal';
import { useI18n } from '@/hooks/useI18n';
import { formatAmount, formatDate } from '@babi/shared/formatters';

export function EqubGroupCard({ cycle, onOpen, onDeleted }) {
  const { t } = useI18n();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const current = Number(cycle.current_week);
  const total = Number(cycle.total_weeks);
  const pct = Math.min(100, Math.round((current / total) * 100));
  const members = Number(cycle.member_count || 0);
  const isComplete = current >= total;

  return (
    <>
      <div
        className="rounded-3xl p-5 space-y-4 border"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderColor: 'var(--color-border)',
        }}
      >
        <button
          type="button"
          onClick={onOpen}
          className="w-full text-left space-y-4"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider" style={{ color: 'var(--color-accent)' }}>
                {t('equbGroupCycle')}
              </p>
              <h3 className="font-heading font-bold text-2xl mt-0.5" style={{ color: 'var(--color-text-strong)' }}>
                {cycle.name}
              </h3>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold numeral" style={{ color: 'var(--color-text-strong)' }}>
                {formatAmount(cycle.weekly_amount, { decimals: 0 })} ETB
              </p>
              <p className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>{t('perWeek')}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-text-muted)' }}>
            <Users className="w-4 h-4" />
            <span>{members} {t('membersLabel')}</span>
            <span>•</span>
            <span>{t('week')} {current} {t('of')} {total}</span>
          </div>

          <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-surface-2)' }}>
            <div
              className="h-full transition-all duration-500"
              style={{
                width: `${pct}%`,
                background: isComplete ? 'var(--color-success)' : 'linear-gradient(90deg, var(--color-accent), #22d3ee)',
              }}
            />
          </div>

          {cycle.next_payout_date ? (
            <div className="flex items-center justify-between text-xs">
              <span style={{ color: 'var(--color-text-muted)' }}>{t('nextPayout')}</span>
              <span className="font-bold" style={{ color: 'var(--color-text-strong)' }}>
                {formatDate(cycle.next_payout_date)}
              </span>
            </div>
          ) : null}
        </button>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg flex items-center gap-1"
            style={{ backgroundColor: 'var(--color-surface-2)', color: 'var(--color-danger)' }}
            aria-label={t('delete')}
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t('delete')}
          </button>
          <button
            type="button"
            onClick={onOpen}
            className="flex items-center gap-1 text-xs font-bold"
            style={{ color: 'var(--color-accent)' }}
          >
            {t('openGroup')} <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <DeleteEqubModal
        open={deleteOpen}
        cycle={cycle}
        onClose={() => setDeleteOpen(false)}
        onDeleted={onDeleted}
      />
    </>
  );
}