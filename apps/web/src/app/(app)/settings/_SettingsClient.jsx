/**
 * @file apps/web/src/app/(app)/settings/_SettingsClient.jsx
 *
 * Settings — Profile, Preferences, Change password, App-lock PIN,
 * Recurring bills management, Sign out.
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, CalendarClock } from 'lucide-react';
import { Card, Input, Button, Modal } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useI18n } from '@/hooks/useI18n';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import { api } from '@/lib/api';
import { appConfig, routes } from '@babi/shared/config';
import { isValidPassword } from '@babi/shared/validators';
import { formatAmount, formatDate } from '@babi/shared/formatters';

export default function SettingsClient() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  const [pinCurrentPassword, setPinCurrentPassword] = useState('');
  const [pinValue, setPinValue] = useState('');
  const [pinBusy, setPinBusy] = useState(false);

  // Recurring bills state
  const [bills, setBills] = useState(null);
  const [billModal, setBillModal] = useState(false);
  const [billName, setBillName] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDay, setBillDay] = useState('');
  const [billBusy, setBillBusy] = useState(false);

  const loadBills = useCallback(async () => {
    try {
      const res = await api.get(routes.api.recurringBills);
      setBills(res.data || []);
    } catch {
      setBills([]);
    }
  }, []);

  useEffect(() => {
    loadBills();
  }, [loadBills]);

  async function handleChangePassword(e) {
    e.preventDefault();
    if (!isValidPassword(newPassword)) {
      showToast(t('valPasswordMin', { min: appConfig.limits.passwordMinLength }));
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast(t('valPasswordMismatch'));
      return;
    }
    setPwBusy(true);
    try {
      await api.post(routes.api.auth.changePassword, { currentPassword, newPassword });
      showToast(t('authPasswordChanged'));
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      showToast(err.message || t('errIncorrectPassword'));
    } finally {
      setPwBusy(false);
    }
  }

  async function handleSetPin(e) {
    e.preventDefault();
    if (!/^\d+$/.test(pinValue) || pinValue.length !== appConfig.limits.pinLength) {
      showToast(t('valPinLength', { length: appConfig.limits.pinLength }));
      return;
    }
    setPinBusy(true);
    try {
      await api.post(routes.api.auth.setPin, {
        currentPassword: pinCurrentPassword,
        pin: pinValue,
      });
      showToast(t('authPinSet'));
      setPinCurrentPassword('');
      setPinValue('');
    } catch (err) {
      showToast(err.message || t('errIncorrectPassword'));
    } finally {
      setPinBusy(false);
    }
  }

  async function handleAddBill(e) {
    e.preventDefault();
    if (!billName.trim() || !billAmount || !billDay) {
      showToast(t('valRequired'));
      return;
    }
    setBillBusy(true);
    try {
      await api.post(routes.api.recurringBills, {
        name: billName.trim(),
        amount: Number(billAmount),
        dayOfMonth: Number(billDay),
      });
      showToast(t('billSaved'));
      setBillModal(false);
      setBillName('');
      setBillAmount('');
      setBillDay('');
      loadBills();
    } catch (err) {
      showToast(err.message || t('errValidation'));
    } finally {
      setBillBusy(false);
    }
  }

  async function handleDeleteBill(id) {
    try {
      await api.delete(`${routes.api.recurringBills}/${id}`);
      showToast(t('billDeleted'));
      loadBills();
    } catch (err) {
      showToast(err.message || t('errValidation'));
    }
  }

  async function handleLogout() {
    await logout();
    router.replace(routes.web.login);
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <h1 className="font-heading font-bold text-2xl" style={{ color: 'var(--color-text-strong)' }}>
        {t('settingsTitle')}
      </h1>

      {/* Profile */}
      <Card>
        <p className="text-[11px] uppercase tracking-wider font-semibold mb-3" style={{ color: 'var(--color-text-muted)' }}>
          {t('authProfileTitle')}
        </p>
        <div className="space-y-1 text-sm">
          <p><span style={{ color: 'var(--color-text-muted)' }}>{t('authProfileName')}:</span> {user?.name || '—'}</p>
          <p><span style={{ color: 'var(--color-text-muted)' }}>{t('authProfileEmail')}:</span> {user?.email || '—'}</p>
          <p><span style={{ color: 'var(--color-text-muted)' }}>{t('authProfilePhone')}:</span> {user?.phone || '—'}</p>
        </div>
      </Card>

      {/* Preferences */}
      <Card>
        <p className="text-[11px] uppercase tracking-wider font-semibold mb-3" style={{ color: 'var(--color-text-muted)' }}>
          {t('authPreferencesTitle')}
        </p>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm">{t('language')}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLang('en')}
                className="px-3 py-1.5 rounded-full text-xs font-semibold"
                style={{
                  backgroundColor: lang === 'en' ? 'var(--color-accent)' : 'var(--color-surface-2)',
                  color: lang === 'en' ? '#fff' : 'var(--color-text)',
                }}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('am')}
                className="px-3 py-1.5 rounded-full text-xs font-semibold"
                style={{
                  backgroundColor: lang === 'am' ? 'var(--color-accent)' : 'var(--color-surface-2)',
                  color: lang === 'am' ? '#fff' : 'var(--color-text)',
                }}
              >
                አማርኛ
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm">{t('theme')}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className="px-3 py-1.5 rounded-full text-xs font-semibold"
                style={{
                  backgroundColor: theme === 'dark' ? 'var(--color-accent)' : 'var(--color-surface-2)',
                  color: theme === 'dark' ? '#fff' : 'var(--color-text)',
                }}
              >
                {t('themeDark')}
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className="px-3 py-1.5 rounded-full text-xs font-semibold"
                style={{
                  backgroundColor: theme === 'light' ? 'var(--color-accent)' : 'var(--color-surface-2)',
                  color: theme === 'light' ? '#fff' : 'var(--color-text)',
                }}
              >
                {t('themeLight')}
              </button>
            </div>
          </div>
        </div>
      </Card>

      {/* Recurring Bills */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4" style={{ color: 'var(--color-accent)' }} />
            <p className="text-[11px] uppercase tracking-wider font-semibold" style={{ color: 'var(--color-text-muted)' }}>
              {t('recurringBills')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBillModal(true)}
            className="text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1"
            style={{ backgroundColor: 'var(--color-accent)', color: '#fff' }}
          >
            <Plus className="w-3.5 h-3.5" />
            {t('addBill')}
          </button>
        </div>
        <p className="text-xs mb-3" style={{ color: 'var(--color-text-muted)' }}>
          {t('recurringBillsHint')}
        </p>
        {bills === null ? (
          <div className="h-12 rounded-xl animate-pulse" style={{ backgroundColor: 'var(--color-surface-2)' }} />
        ) : bills.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{t('noBillsHint')}</p>
        ) : (
          <div className="space-y-2">
            {bills.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl border"
                style={{
                  backgroundColor: 'var(--color-surface-2)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: 'var(--color-text-strong)' }}>
                    {b.name}
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                    ETB {formatAmount(b.amount, { decimals: 0 })} • day {b.day_of_month} • {formatDate(b.next_due_date)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteBill(b.id)}
                  aria-label={t('deleteBill')}
                  className="p-1.5 rounded-lg"
                  style={{ backgroundColor: 'var(--color-surface)', color: 'var(--color-text-muted)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Change password */}
      <Card>
        <p className="text-[11px] uppercase tracking-wider font-semibold mb-3" style={{ color: 'var(--color-text-muted)' }}>
          {t('authChangePassword')}
        </p>
        <form onSubmit={handleChangePassword} className="space-y-3">
          <Input label={t('authCurrentPassword')} type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" />
          <Input label={t('authNewPassword')} type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" />
          <Input label={t('authConfirmPassword')} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" />
          <Button type="submit" loading={pwBusy}>{t('authChangePassword')}</Button>
        </form>
      </Card>

      {/* PIN */}
      <Card>
        <p className="text-[11px] uppercase tracking-wider font-semibold mb-3" style={{ color: 'var(--color-text-muted)' }}>
          {t('authPinLabel')}
        </p>
        <form onSubmit={handleSetPin} className="space-y-3">
          <Input label={t('authCurrentPassword')} type="password" value={pinCurrentPassword} onChange={(e) => setPinCurrentPassword(e.target.value)} autoComplete="current-password" />
          <Input
            label={t('authPinNew', { length: appConfig.limits.pinLength })}
            value={pinValue}
            onChange={(e) => setPinValue(e.target.value.replace(/\D/g, '').slice(0, appConfig.limits.pinLength))}
            inputMode="numeric"
            maxLength={appConfig.limits.pinLength}
          />
          <Button type="submit" loading={pinBusy}>{t('authSetPin')}</Button>
        </form>
      </Card>

      {/* Sign out */}
      <Card>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full py-3 rounded-2xl font-heading font-bold uppercase text-sm"
          style={{ backgroundColor: 'var(--color-danger)', color: '#fff' }}
        >
          {t('authSignOut')}
        </button>
      </Card>

      {/* Add bill modal */}
      <Modal
        open={billModal}
        onClose={() => setBillModal(false)}
        title={t('addBill')}
        footer={<Button type="button" onClick={handleAddBill} loading={billBusy}>{t('save')}</Button>}
      >
        <form onSubmit={handleAddBill} className="space-y-3">
          <Input label={t('billName')} value={billName} onChange={(e) => setBillName(e.target.value)} />
          <Input
            label={t('billAmount')}
            type="number"
            inputMode="decimal"
            value={billAmount}
            onChange={(e) => setBillAmount(e.target.value)}
            placeholder="0.00"
          />
          <Input
            label={t('billDay')}
            type="number"
            inputMode="numeric"
            value={billDay}
            onChange={(e) => setBillDay(e.target.value)}
          />
        </form>
      </Modal>
    </div>
  );
}