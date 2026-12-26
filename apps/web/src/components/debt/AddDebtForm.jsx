/**
 * @file apps/web/src/components/debt/AddDebtForm.jsx
 *
 * New debt form — person + type (lent/owed) + amount + optional due date/note.
 * Opens as a modal from the Debts screen.
 */

'use client';

import { useState } from 'react';
import { Modal, Input, Button, Tabs } from '@/components/ui';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/hooks/useToast';
import { api } from '@/lib/api';
import { appConfig, routes } from '@babi/shared/config';
import { isPositiveAmount, isNonEmptyString } from '@babi/shared/validators';

export function AddDebtForm({ open, onClose, onCreated }) {
  const { t } = useI18n();
  const { showToast } = useToast();

  const [person, setPerson] = useState('');
  const [type, setType] = useState('lent');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!isNonEmptyString(person)) {
      showToast(t('valRequired'));
      return;
    }
    if (!isPositiveAmount(amount)) {
      showToast(t('valAmountPositive'));
      return;
    }
    setBusy(true);
    try {
      await api.post(routes.api.debts, {
        person: person.trim().slice(0, appConfig.limits.personNameMaxLength),
        type,
        amount: Number(amount),
        dueDate: dueDate || null,
        note: note.trim().slice(0, appConfig.limits.noteMaxLength),
      });
      showToast(t('debtSaved'));
      setPerson('');
      setType('lent');
      setAmount('');
      setDueDate('');
      setNote('');
      onClose?.();
      onCreated?.();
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
      title={t('addDebt')}
      footer={
        <Button type="button" onClick={submit} loading={busy}>
          {t('save')}
        </Button>
      }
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
        <Input
          label={t('personName')}
          value={person}
          onChange={(e) => setPerson(e.target.value)}
          maxLength={appConfig.limits.personNameMaxLength}
        />
        <Input
          label={t('amountLabel')}
          type="number"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
        />
        <Input
          label={t('dueDate')}
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
        <Input
          label={t('paymentNote')}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={appConfig.limits.noteMaxLength}
        />
      </div>
    </Modal>
  );
}