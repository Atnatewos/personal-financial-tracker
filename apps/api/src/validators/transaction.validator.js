/**
 * @file apps/api/src/validators/transaction.validator.js
 *
 * Transaction input validators.
 *
 * Body shape:
 *   { type: 'income'|'expense'|'transfer', amount, walletId, toWalletId?, categoryId?, note?, occurredAt? }
 */

const { isPositiveAmount } = require('@babi/shared/validators');
const { appConfig } = require('@babi/shared/config');
const { TRANSACTION_TYPES } = require('../config/constants');

/**
 * Validate a transaction payload. Shared by create and update — the shape
 * rules are identical; only the service layer differs (insert vs reverse+reapply).
 *
 * @param {any} body
 * @returns {{ errors: string[] } | { value: object }}
 */
function validateTransactionBody(body) {
  const errors = [];
  const type = body.type;
  const amount = Number(body.amount);
  const walletId = Number(body.walletId);
  const toWalletId = body.toWalletId !== undefined && body.toWalletId !== null ? Number(body.toWalletId) : null;
  const categoryId = body.categoryId !== undefined && body.categoryId !== null ? Number(body.categoryId) : null;
  const note = typeof body.note === 'string' ? body.note.trim() : '';
  const occurredAt = body.occurredAt || null;

  if (!Object.values(TRANSACTION_TYPES).includes(type)) {
    errors.push('Invalid transaction type.');
  }
  if (!isPositiveAmount(amount)) errors.push('Amount must be positive.');
  if (!Number.isInteger(walletId) || walletId <= 0) errors.push('Invalid walletId.');
  if (note.length > appConfig.limits.noteMaxLength) errors.push('Note is too long.');

  if (type === TRANSACTION_TYPES.TRANSFER) {
    if (!Number.isInteger(toWalletId) || toWalletId <= 0) errors.push('Invalid toWalletId.');
    if (toWalletId === walletId) errors.push('Source and destination wallets must differ.');
    if (categoryId !== null) errors.push('Transfer must not have a category.');
  } else if (type === TRANSACTION_TYPES.INCOME || type === TRANSACTION_TYPES.EXPENSE) {
    if (!Number.isInteger(categoryId) || categoryId <= 0) errors.push('Invalid categoryId.');
    if (toWalletId !== null) errors.push('Income/expense must not have a destination wallet.');
  }

  let occurredAtDate = null;
  if (occurredAt) {
    const d = new Date(occurredAt);
    if (Number.isNaN(d.getTime())) errors.push('Invalid occurredAt date.');
    else occurredAtDate = d.toISOString();
  }

  return errors.length
    ? { errors }
    : {
        value: {
          type,
          amount,
          walletId,
          toWalletId,
          categoryId,
          note,
          occurredAt: occurredAtDate,
        },
      };
}

/**
 * Create validator — same shape as update.
 * @param {any} body
 */
function validateCreateTransaction(body) {
  return validateTransactionBody(body);
}

/**
 * Update validator — same shape as create.
 * @param {any} body
 */
function validateUpdateTransaction(body) {
  return validateTransactionBody(body);
}

module.exports = { validateCreateTransaction, validateUpdateTransaction };