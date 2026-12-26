/**
 * @file apps/api/src/services/equb.service.js
 */

const equbModel = require('../models/equb.model');
const equbPaymentModel = require('../models/equbPayment.model');
const transactionModel = require('../models/transaction.model');
const walletModel = require('../models/wallet.model');
const { withTransaction } = require('../db/pool');
const { httpError } = require('../utils/response');
const { ERROR_CODES, TRANSACTION_TYPES } = require('../config/constants');
const env = require('../config/env');

async function listActiveCycles(userId) {
  return equbModel.listActive(userId);
}

async function createCycle(userId, input) {
  return equbModel.create(userId, input);
}

async function recordPayment(userId, cycleId, payment) {
  return withTransaction(async (client) => {
    const { rows: cycleRows } = await client.query(
      'SELECT * FROM equb_cycles WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [cycleId, userId]
    );
    const cycle = cycleRows[0];
    if (!cycle) throw httpError('Equb cycle not found', ERROR_CODES.NOT_FOUND, 404);
    if (!cycle.is_active) throw httpError('This cycle is no longer active', ERROR_CODES.CONFLICT, 409);
    if (cycle.current_week >= cycle.total_weeks) {
      throw httpError('Equb cycle is complete', ERROR_CODES.CONFLICT, 409);
    }

    const nextWeek = cycle.current_week + 1;
    if (payment.weekNo !== undefined && payment.weekNo !== nextWeek) {
      throw httpError(
        `Week ${payment.weekNo} cannot be recorded — next pending week is ${nextWeek}`,
        ERROR_CODES.VALIDATION_ERROR,
        400
      );
    }

    const { rows: walletRows } = await client.query(
      'SELECT * FROM wallets WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [payment.walletId, userId]
    );
    const wallet = walletRows[0];
    if (!wallet) throw httpError('Wallet not found', ERROR_CODES.NOT_FOUND, 404);
    if (!env.app.allowOverdraft && Number(wallet.balance) < Number(cycle.weekly_amount)) {
      throw httpError('Not enough balance in the selected wallet', ERROR_CODES.INSUFFICIENT_BALANCE, 409);
    }

    const { rows: catRows } = await client.query(
      "SELECT id FROM categories WHERE user_id = $1 AND key = 'other' AND kind = 'expense' LIMIT 1",
      [userId]
    );
    const otherCategory = catRows[0];
    if (!otherCategory) {
      throw httpError('Cannot find a default "Other" expense category', ERROR_CODES.CONFLICT, 409);
    }

    const tx = await transactionModel.insert(client, {
      userId,
      type: TRANSACTION_TYPES.EXPENSE,
      amount: Number(cycle.weekly_amount),
      walletId: payment.walletId,
      toWalletId: null,
      categoryId: otherCategory.id,
      note: `Equb Week ${nextWeek}`,
      occurredAt: null,
    });

    await equbPaymentModel.insert(client, {
      userId,
      cycleId,
      weekNo: nextWeek,
      amount: Number(cycle.weekly_amount),
      walletId: payment.walletId,
      transactionId: tx.id,
    });

    await walletModel.adjustBalance(client, payment.walletId, -Number(cycle.weekly_amount));
    const updatedCycle = await equbModel.incrementWeek(client, cycleId);

    return { cycle: updatedCycle, transaction: tx, weekNo: nextWeek };
  });
}

module.exports = { listActiveCycles, createCycle, recordPayment };