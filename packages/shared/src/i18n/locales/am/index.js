/**
 * @file packages/shared/src/i18n/locales/am/index.js
 */

const common = require('./common');
const nav = require('./nav');
const home = require('./home');
const transaction = require('./transaction');
const history = require('./history');
const debts = require('./debts');
const equb = require('./equb');
const stats = require('./stats');
const settings = require('./settings');
const errors = require('./errors');
const validation = require('./validation');
const auth = require('./auth');
const recurringBills = require('./recurringBills');

module.exports = {
  ...common,
  ...nav,
  ...home,
  ...transaction,
  ...history,
  ...debts,
  ...equb,
  ...stats,
  ...settings,
  ...errors,
  ...validation,
  ...auth,
  ...recurringBills,
};