/**
 * @file apps/api/src/services/transaction.service.js
 *
 * Transaction + atomic wallet mutations — scoped by user_id.
 * Ownership is verified via `walletModel.findById(userId, ...)` before mutation.
 */

const transactionModel = require('../models/transaction.model');
const walletModel = require('../models/wallet.model');
const { withTransaction } = require('../db/pool');
const { httpError } = require('../utils/response');
const { ERROR_CODES, TRANSACTION_TYPES } = require('../config/constants');
const env = require('../config/env');

async function createTransaction(userId, input) {
  return withTransaction(async (client) => {
    // Lock source wallet — must belong to this user
    const { rows: fromRows } = await client.query(
      'SELECT * FROM wallets WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [input.walletId, userId]
    );
    const fromWallet = fromRows[0];
    if (!fromWallet) throw httpError('Source wallet not found', ERROR_CODES.NOT_FOUND, 404);

    let toWallet = null;
    if (input.type === TRANSACTION_TYPES.TRANSFER) {
      if (input.walletId === input.toWalletId) {
        throw httpError('Source and destination wallets must differ', ERROR_CODES.VALIDATION_ERROR, 400);
      }
      const { rows: toRows } = await client.query(
        'SELECT * FROM wallets WHERE id = $1 AND user_id = $2 FOR UPDATE',
        [input.toWalletId, userId]
      );
      toWallet = toRows[0];
      if (!toWallet) throw httpError('Destination wallet not found', ERROR_CODES.NOT_FOUND, 404);
    }

    if (!env.app.allowOverdraft) {
      if (
        (input.type === TRANSACTION_TYPES.EXPENSE || input.type === TRANSACTION_TYPES.TRANSFER) &&
        Number(fromWallet.balance) < input.amount
      ) {
        throw httpError('Not enough balance in the selected wallet', ERROR_CODES.INSUFFICIENT_BALANCE, 409);
      }
    }

    const tx = await transactionModel.insert(client, {
      ...input,
      userId,
    });

    if (input.type === TRANSACTION_TYPES.INCOME) {
      await walletModel.adjustBalance(client, input.walletId, input.amount);
    } else if (input.type === TRANSACTION_TYPES.EXPENSE) {
      await walletModel.adjustBalance(client, input.walletId, -input.amount);
    } else if (input.type === TRANSACTION_TYPES.TRANSFER) {
      await walletModel.adjustBalance(client, input.walletId, -input.amount);
      await walletModel.adjustBalance(client, input.toWalletId, input.amount);
    }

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
    if (!tx) throw httpError('Transaction not found', ERROR_CODES.NOT_FOUND, 404);

    if (tx.type === TRANSACTION_TYPES.INCOME) {
      await walletModel.adjustBalance(client, tx.wallet_id, -tx.amount);
    } else if (tx.type === TRANSACTION_TYPES.EXPENSE) {
      await walletModel.adjustBalance(client, tx.wallet_id, tx.amount);
    } else if (tx.type === TRANSACTION_TYPES.TRANSFER) {
      await walletModel.adjustBalance(client, tx.wallet_id, tx.amount);
      await walletModel.adjustBalance(client, tx.to_wallet_id, -tx.amount);
    }

    await transactionModel.deleteById(client, id);
    return { id };
  });
}

async function listTransactions(userId, filters) {
  return transactionModel.list(userId, filters);
}

module.exports = { createTransaction, deleteTransaction, listTransactions };