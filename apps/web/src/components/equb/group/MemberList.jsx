/**
 * @file apps/web/src/components/equb/group/MemberList.jsx
 *
 * Member list + inline add/edit/delete for a group cycle.
 * One row per member, sorted by payout week (so the payout order is visible).
 */

'use client';

import { useState } from 'react';
import { Plus, Pencil, Trash2, Phone } from 'lucide-react';
import { Modal, Button, Input } from '@/components/ui';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/hooks/useToast';
import { api } from '@/lib/api';
import { appConfig, routes } from '@babi/shared/config';
import { isNonEmptyString } from '@babi/shared/validators';

export function MemberList({ cycle, members, onChanged }) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [payoutWeek, setPayoutWeek] = useState('');
  const [busy, setBusy] = useState(false);

  function openAdd() {
    setName('');
    setPhone('');
    setPayoutWeek(String(Number(cycle.current_week) + members.length + 1));
    setAddOpen(true);
  }

  function openEdit(member) {
    setName(member.name);
    setPhone(member.phone || '');
    setPayoutWeek(String(member.payout_week));
    setEditing(member);
  }

  function close() {
    setAddOpen(false);
    setEditing(null);
  }

  async function submit() {
    if (!isNonEmptyString(name)) { showToast(t('valRequired')); return; }
    const pw = Number.parseInt(payoutWeek, 10);
    if (!Number.isInteger(pw) || pw <= 0) { showToast(t('valRequired')); return; }
    setBusy(true);
    try {
      if (editing) {
        await api.patch(`${routes.api.equb}/${cycle.id}/members/${editing.id}`, {
          name: name.trim().slice(0, appConfig.limits.equbMemberNameMaxLength),
          phone: phone.trim().slice(0, appConfig.limits.equbMemberPhoneMaxLength),
          payoutWeek: pw,
        });
        showToast(t('memberUpdated'));
      } else {
        await api.post(`${routes.api.equb}/${cycle.id}/members`, {
          name: name.trim().slice(0, appConfig.limits.equbMemberNameMaxLength),
          phone: phone.trim().slice(0, appConfig.limits.equbMemberPhoneMaxLength),
          payoutWeek: pw,
        });
        showToast(t('memberAdded'));
      }
      close();
      onChanged?.();
    } catch (err) {
      showToast(err.message || t('errValidation'));
    } finally {
      setBusy(false);
    }
  }

  async function remove(member) {
    setBusy(true);
    try {
      await api.delete(`${routes.api.equb}/${cycle.id}/members/${member.id}`);
      showToast(t('memberRemoved'));
      onChanged?.();
    } catch (err) {
      showToast(err.message || t('errValidation'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="space-y-2">
        {members.length === 0 ? (
          <p className="text-xs text-center py-4" style={{ color: 'var(--color-text-muted)' }}>
            {t('noMembersYet')}
          </p>
        ) : (
          members.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between gap-2 rounded-xl p-3 border"
              style={{ backgroundColor: 'var(--color-surface-2)', borderColor: 'var(--color-border)' }}
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate" style={{ color: 'var(--color-text-strong)' }}>
                  {m.name}
                </p>
                <p className="text-[11px] flex items-center gap-1" style={{ color: 'var(--color-text-muted)' }}>
                  {t('week')} {m.payout_week}
                  {m.phone ? (
                    <>
                      <span>•</span>
                      <Phone className="w-3 h-3" /> {m.phone}
                    </>
                  ) : null}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(m)}
                  className="p-1.5 rounded-lg"
                  style={{ backgroundColor: 'var(--color-surface)', color: 'var(--color-text-muted)' }}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(m)}
                  disabled={busy}
                  className="p-1.5 rounded-lg"
                  style={{ backgroundColor: 'var(--color-surface)', color: 'var(--color-danger)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}

        <button
          type="button"
          onClick={openAdd}
          className="w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 border"
          style={{
            backgroundColor: 'var(--color-surface-2)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-accent)',
          }}
        >
          <Plus className="w-3.5 h-3.5" /> {t('addMember')}
        </button>
      </div>

      <Modal
        open={addOpen || Boolean(editing)}
        onClose={close}
        title={editing ? t('editMember') : t('addMember')}
        footer={<Button type="button" onClick={submit} loading={busy}>{t('save')}</Button>}
      >
        <div className="space-y-3">
          <Input label={t('memberName')} value={name} onChange={(e) => setName(e.target.value)} />
          <Input label={t('memberPhone')} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+251..." />
          <Input
            label={t('payoutWeek')}
            type="number"
            inputMode="numeric"
            value={payoutWeek}
            onChange={(e) => setPayoutWeek(e.target.value)}
          />
        </div>
      </Modal>
    </>
  );
}