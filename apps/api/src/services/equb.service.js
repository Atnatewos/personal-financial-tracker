/**
 * @file apps/api/src/services/equb.service.js
 *
 * Equb business logic (both modes):
 *  - `listActiveCycles` supports an optional `mode` filter ('solo' | 'group').
 *  - `createCycle` accepts `mode`, `adminRole`, `payoutCreatesIncome`,
 *    `payoutWalletId`, `startDate` (group-mode fields — ignored for solo).
 *  - `updateCycle` locks structural fields (weeklyAmount, totalWeeks,
 *    walletId) after the first payment has been recorded.
 *  - `recordPayment` is the SOLO mode weekly payment flow — it debits a
 *    wallet, creates an expense transaction, inserts an equb_payments row,
 *    advances current_week, and pushes next_payout_date by 7 days.
 *  - Group-mode payments/payouts live in `equbMember.service.js`.
 */

const equbModel = require('../models/equb.model');
const equbPaymentModel = require('../models/equbPayment.model');
const transactionModel = require('../models/transaction.model');
const walletModel = require('../models/wallet.model');
const { withTransaction, query } = require('../db/pool');
const { httpError } = require('../utils/response');
const { ERROR_CODES, TRANSACTION_TYPES } = require('../config/constants');
const env = require('../config/env');
const { appConfig } = require('@babi/shared/config');

async function listActiveCycles(userId, mode) {
  return equbModel.listActive(userId, mode);
}

async function createCycle(userId, input) {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS n FROM equb_cycles
      WHERE user_id = $1 AND is_active = TRUE AND archived_at IS NULL`,
    [userId]
  );
  if (rows[0].n >= appConfig.limits.equbMaxActive) {
    throw httpError(
      `Maximum ${appConfig.limits.equbMaxActive} active cycles reached`,
      ERROR_CODES.CONFLICT,
      409
    );
  }
  return equbModel.create(userId, input);
}

async function updateCycle(userId, cycleId, patch) {
  const existing = await equbModel.findById(userId, cycleId);
  if (!existing) throw httpError('Equb cycle not found', ERROR_CODES.NOT_FOUND, 404);

  const hasPayments = Number(existing.current_week) > 0;
  if (hasPayments) {
    if (
      patch.weeklyAmount !== undefined ||
      patch.totalWeeks !== undefined ||
      patch.walletId !== undefined
    ) {
      throw httpError(
        'Cannot change weekly amount, total weeks, or wallet after payments have started',
        ERROR_CODES.CONFLICT,
        409
      );
    }
  }
  return equbModel.updateById(userId, cycleId, patch);
}

async function archiveCycle(userId, cycleId, reason = '') {
  const existing = await equbModel.findById(userId, cycleId);
  if (!existing) throw httpError('Equb cycle not found', ERROR_CODES.NOT_FOUND, 404);
  await equbModel.archive(userId, cycleId, reason);
  return { id: cycleId };
}

async function listPayments(userId, cycleId) {
  const existing = await equbModel.findById(userId, cycleId);
  if (!existing) throw httpError('Equb cycle not found', ERROR_CODES.NOT_FOUND, 404);
  return equbPaymentModel.listByCycle(userId, cycleId);
}

async function recordPayment(userId, cycleId, payment) {
  return withTransaction(async (client) => {
    const { rows: cycleRows } = await client.query(
      'SELECT * FROM equb_cycles WHERE id = $1 AND user_id = $2 AND archived_at IS NULL FOR UPDATE',
      [cycleId, userId]
    );
    const cycle = cycleRows[0];
    if (!cycle) throw httpError('Equb cycle not found', ERROR_CODES.NOT_FOUND, 404);
    if (cycle.mode === 'group') {
      throw httpError(
        'Use member-payment endpoints for group cycles',
        ERROR_CODES.VALIDATION_ERROR,
        400
      );
    }
    if (!cycle.is_active) {
      throw httpError('This cycle is no longer active', ERROR_CODES.CONFLICT, 409);
    }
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
      note: `Equb ${cycle.name} Week ${nextWeek}`,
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

    let updatedCycle = await equbModel.incrementWeek(client, cycleId);
    if (updatedCycle.current_week < updatedCycle.total_weeks) {
      updatedCycle = await equbModel.advanceNextPayout(client, cycleId);
    }

    return { cycle: updatedCycle, transaction: tx, weekNo: nextWeek };
  });
}

module.exports = {
  listActiveCycles,
  createCycle,
  updateCycle,
  archiveCycle,
  listPayments,
  recordPayment,
};