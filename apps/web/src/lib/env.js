/**
 * Web-side environment config.
 *
 * Reads NEXT_PUBLIC_* env vars (inlined by Next at build time) and falls back
 * to safe defaults so the app never crashes on missing config.
 */

export const env = {
  apiBase: process.env.NEXT_PUBLIC_API_BASE || '/api/v1',
  appName: process.env.NEXT_PUBLIC_APP_NAME || 'Babi Financials',
};