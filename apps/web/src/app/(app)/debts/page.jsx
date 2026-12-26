/**
 * @file apps/web/src/app/(app)/debts/page.jsx
 */

import DebtsClient from './_DebtsClient';

export const metadata = {
  title: 'Debts & Equb — Babi Financials',
};

export default function DebtsPage() {
  return <DebtsClient />;
}