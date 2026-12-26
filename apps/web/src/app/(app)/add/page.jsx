/**
 * @file apps/web/src/app/(app)/add/page.jsx
 *
 * Server wrapper for the Add Transaction screen.
 */

import AddClient from './_AddClient';

export const metadata = {
  title: 'Add — Babi Financials',
};

export default function AddPage() {
  return <AddClient />;
}