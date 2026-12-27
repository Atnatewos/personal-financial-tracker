/**
 * @file apps/web/src/components/equb/DeleteEqubModal.jsx
 *
 * Confirmation modal for deleting an Equb cycle.
 *
 * Two operations, one modal:
 *  - Archive (default) — soft-delete. The cycle disappears from active lists
 *    but its members / payments / payouts stay queryable in the DB for audit.
 *  - Permanently delete — hard-delete. Removes the cycle + all attached rows
 *    (members, member payments, payouts) in one DB transaction. Blocked by the
 *    API when any payout has been recorded — the financial history must be
 *    preserved via archive in that case.
 *
 * The modal shows a short summary derived from the cycle's mode (solo/group)
 * so the user knows the blast radius before clicking Delete.
 */

'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/hooks/useToast';
import { api } from '@/lib/api';
import { routes } from '@babi/shared/config';
import { formatAmount } from '@babi/shared/formatters';

/**
 * @param {{
 *   open: boolean,
 *   cycle: object | null,
 *   onClose: () => void,
 *   onDeleted: () => void,
 * }} props
 */
export function DeleteEqubModal({ open, cycle, onClose, onDeleted }) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [hard, setHard] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!cycle) return null;

  const isGroup = cycle.mode === 'group';
  const members = Number(cycle.member_count || 0);
  const paid = Number(cycle.total_paid || 0);

  async function confirm() {
    setBusy(true);
    try {
      const url = hard
        ? `${routes.api.equb}/${cycle.id}?hard=true`
        : `${routes.api.equb}/${cycle.id}`;
      await api.delete(url);
      showToast(hard ? t('equbHardDeleted') : t('equbDeleted'));
      onClose?.();
      onDeleted?.();
    } catch (err) {
      showToast(err.message || t('errValidation'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      title={t('deleteEqubConfirm')}
      footer={
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex-1 py-2.5 rounded-xl text-xs font-semibold border"
            style={{
              backgroundColor: 'var(--color-surface-2)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text)',
            }}
          >
            {t('cancel')}
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={busy}
            className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--color-danger)', opacity: busy ? 0.6 : 1 }}
          >
            {busy ? t('saving') : t('delete')}
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        <p className="text-sm font-semibold" style={{ color: 'var(--color-text-strong)' }}>
          {cycle.name}
        </p>
        <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
          {isGroup
            ? t('deleteEqubGroupSummary', { members })
            : t('deleteEqubSoloSummary', { weeks: cycle.total_weeks })}
          {paid > 0
            ? ` · ETB ${formatAmount(paid, { decimals: 0 })} ${t('alreadyPaid')}`
            : ''}
        </p>

        <label
          className="flex items-start gap-2 text-xs rounded-xl p-3 border cursor-pointer"
          style={{
            backgroundColor: 'var(--color-surface-2)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-text)',
          }}
        >
          <input
            type="checkbox"
            checked={hard}
            onChange={(e) => setHard(e.target.checked)}
            className="mt-0.5"
          />
          <span>
            <span className="font-semibold block" style={{ color: 'var(--color-danger)' }}>
              {t('deleteEqubHardLabel')}
            </span>
            <span style={{ color: 'var(--color-text-muted)' }}>
              {t('deleteEqubHardHint')}
            </span>
          </span>
        </label>
      </div>
    </Modal>
  );
}