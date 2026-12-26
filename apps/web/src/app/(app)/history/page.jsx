/**
 * @file apps/web/src/app/(app)/history/page.jsx
 *
 * Server wrapper for the History screen.
 */

import HistoryClient from './_HistoryClient';

export const metadata = {
  title: 'History — Babi Financials',
};

export default function HistoryPage() {
  return <HistoryClient />;
}