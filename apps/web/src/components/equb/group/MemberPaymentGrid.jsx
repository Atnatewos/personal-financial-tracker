/**
 * @file apps/web/src/components/equb/group/MemberPaymentGrid.jsx
 *
 * Members × weeks grid — the heartbeat of group Equb tracking.
 *   - Rows = members
 *   - Columns = weeks 1..total_weeks
 *   - Cell = paid (✓) or empty
 *   - Tapping an empty cell records a payment; tapping a paid cell removes it.
 *   - The current week column is highlighted.
 */

'use client';

import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { Modal, Button, Input } from '@/components/ui';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/hooks/useToast';
import { api } from '@/lib/api';
import { routes } from '@babi/shared/config';
import { isPositiveAmount } from '@babi/shared/validators';

export function MemberPaymentGrid({ cycle, members, payments, onChanged }) {
  const { t } = useI18n();
  const { showToast } = useToast();

  // Build a quick lookup: `${memberId}:${weekNo}` → payment row
  const lookup = new Map();
  for (const p of payments) {
    lookup.set(`${p.member_id}:${p.week_no}`, p);
  }

  const [pendingCell, setPendingCell] = useState(null); // { memberId, weekNo }
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  function onCellClick(member, weekNo) {
    const key = `${member.id}:${weekNo}`;
    const existing = lookup.get(key);
    if (existing) {
      // Paid → offer to remove via confirm
      removePayment(member, weekNo);
      return;
    }
    setAmount(String(cycle.weekly_amount));
    setNote('');
    setPendingCell({ memberId: member.id, weekNo });
  }

  async function submitPayment() {
    if (!pendingCell) return;
    if (!isPositiveAmount(amount)) { showToast(t('valAmountPositive')); return; }
    setBusy(true);
    try {
      await api.post(`${routes.api.equb}/${cycle.id}/member-payments`, {
        memberId: pendingCell.memberId,
        weekNo: pendingCell.weekNo,
        amount: Number(amount),
        note: note.trim(),
      });
      showToast(t('memberPaymentSaved'));
      setPendingCell(null);
      onChanged?.();
    } catch (err) {
      showToast(err.message || t('errValidation'));
    } finally {
      setBusy(false);
    }
  }

  async function removePayment(member, weekNo) {
    setBusy(true);
    try {
      await api.delete(`${routes.api.equb}/${cycle.id}/member-payments/${member.id}/${weekNo}`);
      showToast(t('memberPaymentRemoved'));
      onChanged?.();
    } catch (err) {
      showToast(err.message || t('errValidation'));
    } finally {
      setBusy(false);
    }
  }

  const totalWeeks = Number(cycle.total_weeks);
  const weeks = Array.from({ length: totalWeeks }, (_, i) => i + 1);

  return (
    <>
      <div className="overflow-x-auto rounded-2xl border" style={{ borderColor: 'var(--color-border)' }}>
        <table className="text-xs w-full min-w-max">
          <thead>
            <tr style={{ backgroundColor: 'var(--color-surface-2)' }}>
              <th
                className="text-left px-3 py-2 font-semibold sticky left-0 z-10"
                style={{ backgroundColor: 'var(--color-surface-2)', color: 'var(--color-text-muted)', minWidth: '120px' }}
              >
                {t('memberLabel')}
              </th>
              {weeks.map((w) => (
                <th
                  key={w}
                  className="px-2 py-2 font-semibold text-center"
                  style={{
                    color: w === cycle.current_week ? 'var(--color-accent)' : 'var(--color-text-muted)',
                    backgroundColor: w === cycle.current_week ? 'color-mix(in srgb, var(--color-accent) 15%, var(--color-surface-2))' : 'var(--color-surface-2)',
                  }}
                >
                  {w}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id} style={{ borderTop: '1px solid var(--color-border)' }}>
                <td
                  className="px-3 py-2 font-semibold sticky left-0 z-10"
                  style={{
                    backgroundColor: 'var(--color-surface)',
                    color: m.payout_week === cycle.current_week + 1 ? 'var(--color-accent)' : 'var(--color-text)',
                  }}
                >
                  {m.name}
                  {m.payout_week === cycle.current_week + 1 ? (
                    <span className="ml-1 text-[10px] font-bold" style={{ color: 'var(--color-accent)' }}>
                      ({t('getsPayout')})
                    </span>
                  ) : null}
                </td>
                {weeks.map((w) => {
                  const paid = lookup.get(`${m.id}:${w}`);
                  const isCurrent = w === cycle.current_week + 1;
                  return (
                    <td key={w} className="p-1 text-center">
                      <button
                        type="button"
                        onClick={() => onCellClick(m, w)}
                        disabled={busy}
                        className="w-8 h-8 rounded-lg flex items-center justify-center mx-auto transition-colors"
                        style={{
                          backgroundColor: paid
                            ? 'color-mix(in srgb, var(--color-success) 20%, transparent)'
                            : 'var(--color-surface-2)',
                          border: `1px solid ${isCurrent ? 'var(--color-accent)' : 'var(--color-border)'}`,
                          color: paid ? 'var(--color-success)' : 'var(--color-text-muted)',
                        }}
                      >
                        {paid ? <Check className="w-4 h-4" /> : null}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={Boolean(pendingCell)}
        onClose={() => setPendingCell(null)}
        title={t('recordMemberPayment')}
        footer={<Button type="button" onClick={submitPayment} loading={busy}>{t('save')}</Button>}
      >
        <div className="space-y-3">
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
            {t('week')} {pendingCell?.weekNo}
          </p>
          <Input label={t('paymentAmount')} type="number" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <Input label={t('paymentNote')} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      </Modal>
    </>
  );
}