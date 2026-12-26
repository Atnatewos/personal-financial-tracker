/**
 * @file apps/web/src/app/(auth)/login/page.jsx
 *
 * Server component wrapper — renders the client login form.
 */

import LoginClient from './_LoginClient';

export const metadata = {
  title: 'Sign in — Babi Financials',
};

export default function LoginPage() {
  return <LoginClient />;
}