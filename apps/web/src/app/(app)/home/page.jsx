/**
 * @file apps/web/src/app/(app)/home/page.jsx
 *
 * Server wrapper for the Home screen.
 */

import HomeClient from './_HomeClient';

export const metadata = {
  title: 'Home — Babi Financials',
};

export default function HomePage() {
  return <HomeClient />;
}