/**
 * @file apps/api/src/services/transaction.service.js
 *
 * Transaction + atomic wallet mutations — scoped by user_id.
 *
 * Invariants enforced across every mutation:
 *  - Wallet rows are locked FOR UPDATE before balance change.
 *  - A transaction's row and its wallet effects are always changed together
 *    inside one DB transaction — a failure anywhere rolls everything back.
 *  - Overdraft protection uses the same policy (`env.app.allowOverdraft`)
 *    for both create and update.
 */

const transactionModel = require('../models/transaction.model');
const walletModel = require('../models/wallet.model');
const { withTransaction } = require('../db/pool');
const { httpError } = require('../utils/response');
const { ERROR_CODES, TRANSACTION_TYPES } = require('../config/constants');
const env = require('../config/env');

/**
 * Apply the wallet balance effects of a transaction payload.
 * Positive `direction` applies the effects; negative reverses them.
 *
 * Used by create (direction=+1), update (reverse old then apply new),
 * and delete (direction=-1). Single source of truth for the sign rules.
 *
 * @param {import('pg').PoolClient} client
 * @param {object} tx
 * @param {1|-1} direction
 */
async function applyWalletEffects(client, tx, direction) {
  const amount = Number(tx.amount) * direction;

  if (tx.type === TRANSACTION_TYPES.INCOME) {
    await walletModel.adjustBalance(client, tx.wallet_id, amount);
  } else if (tx.type === TRANSACTION_TYPES.EXPENSE) {
    await walletModel.adjustBalance(client, tx.wallet_id, -amount);
  } else if (tx.type === TRANSACTION_TYPES.TRANSFER) {
    await walletModel.adjustBalance(client, tx.wallet_id, -amount);
    await walletModel.adjustBalance(client, tx.to_wallet_id, amount);
  }
}

/**
 * Assert that the two wallets involved in a transfer are distinct and belong
 * to the user. Locks both rows so concurrent edits cannot interleave.
 *
 * @param {import('pg').PoolClient} client
 * @param {number} userId
 * @param {{ walletId: number, toWalletId?: number|null }} data
 */
async function lockAndValidateWallets(client, userId, data) {
  const { rows: fromRows } = await client.query(
    'SELECT * FROM wallets WHERE id = $1 AND user_id = $2 FOR UPDATE',
    [data.walletId, userId]
  );
  if (!fromRows[0]) {
    throw httpError('Source wallet not found', ERROR_CODES.NOT_FOUND, 404);
  }

  if (data.type === TRANSACTION_TYPES.TRANSFER) {
    if (data.walletId === data.toWalletId) {
      throw httpError(
        'Source and destination wallets must differ',
        ERROR_CODES.VALIDATION_ERROR,
        400
      );
    }
    const { rows: toRows } = await client.query(
      'SELECT * FROM wallets WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [data.toWalletId, userId]
    );
    if (!toRows[0]) {
      throw httpError('Destination wallet not found', ERROR_CODES.NOT_FOUND, 404);
    }
  }
}

/**
 * Guard against overdraft. No-op when `env.app.allowOverdraft` is enabled.
 * Re-locks the source wallet to read the latest balance in the same tx.
 */
async function assertSufficientBalance(client, userId, data) {
  if (env.app.allowOverdraft) return;

  const isDebit =
    data.type === TRANSACTION_TYPES.EXPENSE ||
    data.type === TRANSACTION_TYPES.TRANSFER;
  if (!isDebit) return;

  const { rows } = await client.query(
    'SELECT balance FROM wallets WHERE id = $1 AND user_id = $2',
    [data.walletId, userId]
  );
  if (!rows[0]) {
    throw httpError('Source wallet not found', ERROR_CODES.NOT_FOUND, 404);
  }
  if (Number(rows[0].balance) < data.amount) {
    throw httpError(
      'Not enough balance in the selected wallet',
      ERROR_CODES.INSUFFICIENT_BALANCE,
      409
    );
  }
}

async function createTransaction(userId, input) {
  return withTransaction(async (client) => {
    await lockAndValidateWallets(client, userId, input);
    await assertSufficientBalance(client, userId, input);

    const tx = await transactionModel.insert(client, { ...input, userId });
    await applyWalletEffects(client, tx, 1);
    return tx;
  });
}

async function deleteTransaction(userId, id) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM transactions WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [id, userId]
    );
    const tx = rows[0];
    if (!tx) {
      throw httpError('Transaction not found', ERROR_CODES.NOT_FOUND, 404);
    }

    await applyWalletEffects(client, tx, -1);
    await transactionModel.deleteById(client, id);
    return { id };
  });
}

/**
 * Update a transaction atomically.
 *
 * Flow inside one DB transaction:
 *  1. Lock the transaction row (prevents concurrent edits on the same row).
 *  2. Lock the NEW wallets involved (both if transfer) and validate ownership.
 *  3. Reverse the OLD wallet effects.
 *  4. Overdraft check on the NEW shape using the post-reverse balances.
 *     (If the user is shuffling money between two wallets, reversal frees
 *     the source balance before we check — which is exactly what we want.)
 *  5. UPDATE the row.
 *  6. Apply the NEW wallet effects.
 *
 * Steps 3+6 share `applyWalletEffects` with create/delete so the sign rules
 * cannot drift between code paths.
 */
async function updateTransaction(userId, id, input) {
  return withTransaction(async (client) => {
    // 1. Lock the existing row
    const { rows } = await client.query(
      'SELECT * FROM transactions WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [id, userId]
    );
    const original = rows[0];
    if (!original) {
      throw httpError('Transaction not found', ERROR_CODES.NOT_FOUND, 404);
    }

    // 2. Lock and validate wallets for the NEW shape
    await lockAndValidateWallets(client, userId, input);

    // 3. Reverse old effects first so overdraft checks see post-reversal state
    await applyWalletEffects(client, original, -1);

    // 4. Overdraft check for the NEW shape
    await assertSufficientBalance(client, userId, input);

    // 5. Persist new field values
    const updated = await transactionModel.updateById(client, id, input);

    // 6. Apply new effects
    await applyWalletEffects(client, updated, 1);

    return updated;
  });
}

async function listTransactions(userId, filters) {
  return transactionModel.list(userId, filters);
}

module.exports = {
  createTransaction,
  updateTransaction,
  deleteTransaction,
  listTransactions,
};