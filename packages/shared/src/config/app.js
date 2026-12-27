/**
 * @file packages/shared/src/config/app.js
 *
 * Application-level defaults shared by API and web. Every brand string,
 * limit, storage key, and route prefix that used to be hardcoded in
 * components lives here.
 */

const appConfig = {
  name: 'Babi Financials',
  currency: 'ETB',
  currencyDecimals: 2,
  locale: 'en-US',
  defaultTimezone: 'Africa/Addis_Ababa',
  allowOverdraft: false,

  branding: {
    mark: 'B',
    title: 'BABI',
    titleAccent: 'FINANCIALS',
    tagline: 'Personal Money Flow',
    fullTitle: 'Babi Financials - Personal Money Flow',
  },

  storageKeys: {
    theme: 'babi_theme',
    lang: 'babi_lang',
    queryCache: 'babi_query_cache_v1',
    authSnapshot: 'babi_auth_snapshot_v1',
  },

  limits: {
    amountMax: 99_999_999.99,
    noteMaxLength: 200,
    personNameMaxLength: 80,
    nameMinLength: 2,
    pinLength: 4,
    passwordMinLength: 8,
    passwordMaxLength: 128,
  },

  /**
   * Client-side query cache + offline read settings.
   */
  cache: {
    staleTimeMs: 30_000,
    gcTimeMs: 24 * 60 * 60 * 1000,
    persistDebounceMs: 250,
  },

  /**
   * API retry settings for transient failures.
   */
  api: {
    retryAttempts: 2,
    retryDelayMs: 250,
    retryOnCodes: ['ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN'],
  },

  /**
   * Progressive Web App / service worker configuration.
   *
   * The service worker is hand-written (`public/sw.js`) — no `next-pwa`
   * dependency. It implements three caching strategies keyed by URL pattern:
   *  - `shell`:     cache-first, precached on install (app shell + fonts)
   *  - `api`:       network-first with cache fallback (API responses)
   *  - `assets`:    stale-while-revalidate (Next.js static chunks)
   *
   * `apiCacheMaxAgeMs` bounds how long an API response is considered fresh
   * in the SW cache. The in-app `queryCache` (queryCache.js) is separate and
   * has its own TTL — the SW cache is only consulted when the network fails.
   */
  pwa: {
    swPath: '/sw.js',
    scope: '/',
    cachePrefix: 'babi',
    cacheVersion: 'v1',
    shellRoutes: [
      '/',
      '/login',
      '/register',
      '/home',
      '/add',
      '/history',
      '/stats',
      '/debts',
      '/settings',
    ],
    offlineFallbackPath: '/offline',
    apiCacheMaxAgeMs: 24 * 60 * 60 * 1000,
    updateCheckMs: 60 * 60 * 1000,
  },

  features: {
    receipts: false,
    pwaInstall: true,
    offlineRead: true,
  },
};

module.exports = { appConfig };