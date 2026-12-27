/**
 * @file packages/shared/src/config/app.js
 *
 * Application-level defaults shared by API and web.
 */

/**
 * @file packages/shared/src/config/app.js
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

    debtMaxOpen: 500,
    equbMaxActive: 20,
    equbTotalWeeksMax: 200,
    equbNameMaxLength: 60,
    equbWeeklyMin: 1,

    // Group-mode additions
    equbMaxMembers: 100,         // max members per group cycle
    equbMemberNameMaxLength: 80,
    equbMemberPhoneMaxLength: 30,
  },

  cache: {
    staleTimeMs: 30_000,
    gcTimeMs: 24 * 60 * 60 * 1000,
    persistDebounceMs: 250,
  },

  api: {
    retryAttempts: 2,
    retryDelayMs: 250,
    retryOnCodes: ['ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN'],
  },

  pwa: {
    swPath: '/sw.js',
    scope: '/',
    cachePrefix: 'babi',
    cacheVersion: 'v1',
    shellRoutes: [
      '/', '/login', '/register', '/home', '/add',
      '/history', '/stats', '/debts', '/settings',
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