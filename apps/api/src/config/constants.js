/**
 * Backend-only constants. Values that are part of the domain model but are
 * not runtime configuration. Everything else belongs in env.js or
 * packages/shared/src/config/*.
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

const SESSION_COOKIE_NAME = 'babi_session';

module.exports = {
  TRANSACTION_TYPES,
  DEBT_TYPES,
  ERROR_CODES,
  SESSION_COOKIE_NAME,
};