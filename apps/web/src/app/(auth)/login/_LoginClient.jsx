/**
 * @file apps/web/src/app/(auth)/login/_LoginClient.jsx
 *
 * Login form — config-driven: labels via i18n, routes via `@babi/shared/config`,
 * validation via `@babi/shared/validators`.
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Input, Button } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { useI18n } from '@/hooks/useI18n';
import { routes } from '@babi/shared/config';
import { splitIdentifier, isValidEmail, isValidPhone } from '@babi/shared/validators';

export default function LoginClient() {
  const router = useRouter();
  const { login } = useAuth();
  const { showToast } = useToast();
  const { t } = useI18n();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!identifier.trim() || !password) {
      setError(t('valIdentifierRequired'));
      return;
    }
    const { email, phone } = splitIdentifier(identifier);
    if (email && !isValidEmail(email)) return setError(t('valEmailInvalid'));
    if (phone && !isValidPhone(phone)) return setError(t('valPhoneInvalid'));

    setBusy(true);
    try {
      await login({ email, phone, password });
      showToast(t('authWelcomeBack'));
      router.replace(routes.web.home);
    } catch (err) {
      setError(err.message || t('errInvalidCredentials'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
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
        placeholder={t('authPasswordPlaceholder')}
        autoComplete="current-password"
      />

      {error ? (
        <p className="text-xs text-center" style={{ color: 'var(--color-danger)' }}>
          {error}
        </p>
      ) : null}

      <Button type="submit" loading={busy}>
        {t('authSignInButton')}
      </Button>

      <p className="text-xs text-center pt-2" style={{ color: 'var(--color-text-muted)' }}>
        {t('authNewHere')}{' '}
        <Link
          href={routes.web.register}
          className="font-semibold"
          style={{ color: 'var(--color-accent)' }}
        >
          {t('authCreateAccountLink')}
        </Link>
      </p>
    </form>
  );
}