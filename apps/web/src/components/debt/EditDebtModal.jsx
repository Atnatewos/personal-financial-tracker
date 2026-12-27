/**
 * @file apps/web/src/components/debt/EditDebtModal.jsx
 *
 * Edit an existing debt's editable fields (person, type, amount, due date,
 * note). Amount cannot drop below the already-paid amount — enforced by the
 * service layer; UI mirrors the constraint with a local hint.
 */

'use client';

import { useEffect, useState } from 'react';
import { Modal, Button, Input, Tabs } from '@/components/ui';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/hooks/useToast';
import { api } from '@/lib/api';
import { appConfig, routes } from '@babi/shared/config';
import { isNonEmptyString, isPositiveAmount } from '@babi/shared/validators';

export function EditDebtModal({ open, debt, onClose, onSaved }) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [person, setPerson] = useState('');
  const [type, setType] = useState('lent');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !debt) return;
    setPerson(debt.person || '');
    setType(debt.type || 'lent');
    setAmount(String(debt.amount || ''));
    setDueDate(debt.due_date ? debt.due_date.slice(0, 10) : '');
    setNote(debt.note || '');
  }, [open, debt]);

  async function submit() {
    if (!isNonEmptyString(person)) { showToast(t('valRequired')); return; }
    if (!isPositiveAmount(amount)) { showToast(t('valAmountPositive')); return; }
    if (Number(amount) < Number(debt.paid)) {
      showToast(t('amountBelowPaid'));
      return;
    }
    setBusy(true);
    try {
      await api.patch(`${routes.api.debts}/${debt.id}`, {
        person: person.trim().slice(0, appConfig.limits.personNameMaxLength),
        type,
        amount: Number(amount),
        dueDate: dueDate || null,
        note: note.trim().slice(0, appConfig.limits.noteMaxLength),
      });
      showToast(t('debtUpdated'));
      onClose?.();
      onSaved?.();
    } catch (err) {
      showToast(err.message || t('errValidation'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('editDebt')}
      footer={<Button type="button" onClick={submit} loading={busy}>{t('save')}</Button>}
    >
      <div className="space-y-3">
        <Tabs
          items={[
            { value: 'lent', label: t('owedToMe') },
            { value: 'owed', label: t('iOwe') },
          ]}
          value={type}
          onChange={setType}
        />
        <Input label={t('personName')} value={person} onChange={(e) => setPerson(e.target.value)} />
        <Input
          label={`${t('amountLabel')} (${t('paid')}: ${Number(debt?.paid || 0).toLocaleString()})`}
          type="number"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Input label={t('dueDate')} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        <Input label={t('paymentNote')} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
    </Modal>
  );
}