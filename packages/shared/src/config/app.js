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

  /**
   * Brand strings rendered in headers, auth pages, and page metadata.
   * Update these once and they flow through the whole app.
   */
  branding: {
    mark: 'B',                    // single-letter logo mark
    title: 'BABI',                // main title (first line)
    titleAccent: 'FINANCIALS',    // accent segment (second half)
    tagline: 'Personal Money Flow',
    fullTitle: 'Babi Financials - Personal Money Flow',
  },

  /**
   * localStorage keys. Kept in one place so a future migration can bump
   * the version prefix (e.g. `v2`).
   */
  storageKeys: {
    theme: 'babi_theme',
    lang: 'babi_lang',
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

  features: {
    receipts: false,
    pwaInstall: true,
  },
};

module.exports = { appConfig };