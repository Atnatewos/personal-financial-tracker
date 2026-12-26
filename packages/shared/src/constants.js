/**
 * Shared domain constants used by both API and web.
 * Keep in sync with apps/api/src/config/constants.js — that module re-exports
 * these values plus backend-only additions.
 */

const TRANSACTION_TYPES = Object.freeze({
  INCOME: 'income',
  EXPENSE: 'expense',
  TRANSFER: 'transfer',
});

const DEBT_TYPES = Object.freeze({
  LENT: 'lent',
  OWED: 'owed',
});

const ERROR_CODES = Object.freeze({
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  INSUFFICIENT_BALANCE: 'INSUFFICIENT_BALANCE',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
});

module.exports = {
  TRANSACTION_TYPES,
  DEBT_TYPES,
  ERROR_CODES,
};