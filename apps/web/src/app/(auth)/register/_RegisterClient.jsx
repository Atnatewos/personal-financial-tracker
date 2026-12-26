/**
 * @file apps/web/src/app/(auth)/register/_RegisterClient.jsx
 *
 * Registration form — config-driven labels, routes, and validation.
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Input, Button } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { useI18n } from '@/hooks/useI18n';
import { appConfig, routes } from '@babi/shared/config';
import {
  splitIdentifier,
  isValidEmail,
  isValidPhone,
  isValidPassword,
} from '@babi/shared/validators';

export default function RegisterClient() {
  const router = useRouter();
  const { register } = useAuth();
  const { showToast } = useToast();
  const { t } = useI18n();

  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (name.trim().length < appConfig.limits.nameMinLength) {
      return setError(t('valNameMin', { min: appConfig.limits.nameMinLength }));
    }
    if (!identifier.trim()) return setError(t('valIdentifierRequired'));

    const { email, phone } = splitIdentifier(identifier);
    if (email && !isValidEmail(email)) return setError(t('valEmailInvalid'));
    if (phone && !isValidPhone(phone)) return setError(t('valPhoneInvalid'));

    if (!isValidPassword(password)) {
      return setError(t('valPasswordMin', { min: appConfig.limits.passwordMinLength }));
    }
    if (password !== confirm) return setError(t('valPasswordMismatch'));

    setBusy(true);
    try {
      await register({ name: name.trim(), email, phone, password });
      showToast(t('authAccountCreated'));
      router.replace(routes.web.home);
    } catch (err) {
      setError(err.message || t('errValidation'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label={t('authName')}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={t('authNamePlaceholder')}
        autoComplete="name"
      />
      <Input
        label={t('authEmailOrPhone')}
        value={identifier}
        onChange={(e) => setIdentifier(e.target.value)}
        placeholder={t('authEmailOrPhonePlaceholder')}
        autoComplete="username"
      />
      <Input
        label={t('authPassword')}
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder={t('authPasswordNewPlaceholder', { min: appConfig.limits.passwordMinLength })}
        autoComplete="new-password"
      />
      <Input
        label={t('authPasswordConfirm')}
        type="password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        placeholder={t('authPasswordConfirmPlaceholder')}
        autoComplete="new-password"
      />

      {error ? (
        <p className="text-xs text-center" style={{ color: 'var(--color-danger)' }}>
          {error}
        </p>
      ) : null}

      <Button type="submit" loading={busy}>
        {t('authCreateAccountButton')}
      </Button>

      <p className="text-xs text-center pt-2" style={{ color: 'var(--color-text-muted)' }}>
        {t('authHaveAccount')}{' '}
        <Link
          href={routes.web.login}
          className="font-semibold"
          style={{ color: 'var(--color-accent)' }}
        >
          {t('authSignInLink')}
        </Link>
      </p>
    </form>
  );
}