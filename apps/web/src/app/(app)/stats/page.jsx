/**
 * @file apps/web/src/app/(app)/stats/page.jsx
 */

import StatsClient from './_StatsClient';

export const metadata = {
  title: 'Stats — Babi Financials',
};

export default function StatsPage() {
  return <StatsClient />;
}