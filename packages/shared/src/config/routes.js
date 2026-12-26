/**
 * @file packages/shared/src/config/routes.js
 *
 * Single source of truth for every route + API path used in the app.
 * Components, hooks, and API clients reference `routes.web.*` and
 * `routes.api.*` — no literal path strings in JSX/JS.
 */

const routes = {
  /**
   * Web (browser-visible) routes.
   */
  web: {
    root: '/',
    login: '/login',
    register: '/register',
    home: '/home',
    add: '/add',
    history: '/history',
    debts: '/debts',
    stats: '/stats',
    settings: '/settings',
  },

  /**
   * API paths under `/api/v1`. Used by the `api` fetch wrapper — the base
   * path itself is prefixed by `env.apiBase`.
   */
api: {
    auth: {
      session: '/auth/session',
      login: '/auth/login',
      register: '/auth/register',
      logout: '/auth/logout',
      changePassword: '/auth/change-password',
      setPin: '/auth/pin',
      verifyPin: '/auth/verify-pin',
      preferences: '/auth/preferences',
    },
    wallets: '/wallets',
    categories: '/categories',
    transactions: '/transactions',
    debts: '/debts',
    equb: '/equb',
    budgets: '/budgets',
    recurringBills: '/recurring-bills',
    stats: {
      monthly: '/stats/monthly',
    },
    export: {
      csv: '/export/csv',
    },
    uploads: {
      sign: '/uploads/sign',
    },
    health: '/health',
  },
};

module.exports = { routes };