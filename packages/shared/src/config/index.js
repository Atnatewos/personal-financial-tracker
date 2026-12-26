/**
 * @file packages/shared/src/config/index.js
 */

const { theme } = require('./theme');
const { appConfig } = require('./app');
const { routes } = require('./routes');
const { defaultWallets } = require('./wallets');
const { defaultExpenseCategories, defaultIncomeCategories } = require('./categories');

module.exports = {
  theme,
  appConfig,
  routes,
  defaultWallets,
  defaultExpenseCategories,
  defaultIncomeCategories,
};