/**
 * @file apps/web/src/app/(auth)/register/page.jsx
 */

import RegisterClient from './_RegisterClient';

export const metadata = {
  title: 'Create account — Babi Financials',
};

export default function RegisterPage() {
  return <RegisterClient />;
}