/**
 * @file apps/api/src/services/debt.service.js
 *
 * Debt business logic: full CRUD, payment history, status transitions.
 * Invariants: ownership checked on every mutation; `paid` stays in sync
 * with the payment log inside one DB transaction.
 */

const debtModel = require('../models/debt.model');
const debtPaymentModel = require('../models/debtPayment.model');
const { withTransaction, query } = require('../db/pool');
const { httpError } = require('../utils/response');
const { ERROR_CODES } = require('../config/constants');
const { appConfig } = require('@babi/shared/config');

async function listDebts(userId) {
  return debtModel.list(userId);
}

async function createDebt(userId, input) {
  const { rows } = await query(
    'SELECT COUNT(*)::int AS n FROM debts WHERE user_id = $1 AND archived_at IS NULL',
    [userId]
  );
  if (rows[0].n >= appConfig.limits.debtMaxOpen) {
    throw httpError(
      `Maximum ${appConfig.limits.debtMaxOpen} active debts reached`,
      ERROR_CODES.CONFLICT,
      409
    );
  }
  return debtModel.create(userId, input);
}

async function updateDebt(userId, debtId, patch) {
  const existing = await debtModel.findById(userId, debtId);
  if (!existing) throw httpError('Debt not found', ERROR_CODES.NOT_FOUND, 404);

  // Amount cannot drop below what has already been paid.
  if (patch.amount !== undefined && Number(patch.amount) < Number(existing.paid)) {
    throw httpError(
      'Amount cannot be less than the already-paid amount',
      ERROR_CODES.VALIDATION_ERROR,
      400
    );
  }
  return debtModel.updateById(userId, debtId, patch);
}

async function archiveDebt(userId, debtId) {
  const existing = await debtModel.findById(userId, debtId);
  if (!existing) throw httpError('Debt not found', ERROR_CODES.NOT_FOUND, 404);
  await debtModel.archive(userId, debtId);
  return { id: debtId };
}

async function listPayments(userId, debtId) {
  const existing = await debtModel.findById(userId, debtId);
  if (!existing) throw httpError('Debt not found', ERROR_CODES.NOT_FOUND, 404);
  return debtPaymentModel.listByDebt(userId, debtId);
}

async function recordPayment(userId, debtId, payment) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM debts WHERE id = $1 AND user_id = $2 AND archived_at IS NULL FOR UPDATE',
      [debtId, userId]
    );
    const debt = rows[0];
    if (!debt) throw httpError('Debt not found', ERROR_CODES.NOT_FOUND, 404);

    const remaining = Number(debt.amount) - Number(debt.paid);
    if (remaining <= 0) throw httpError('This debt is already fully paid', ERROR_CODES.CONFLICT, 409);

    const amount = Math.min(Number(payment.amount), remaining);
    if (amount <= 0) throw httpError('Amount must be positive', ERROR_CODES.VALIDATION_ERROR, 400);

    await debtPaymentModel.insert(client, { userId, debtId, amount, note: payment.note || '' });
    const updatedDebt = await debtModel.adjustPaid(client, debtId, amount);
    return {
      debt: { ...updatedDebt, remaining: Number(updatedDebt.amount) - Number(updatedDebt.paid) },
      payment: { amount },
    };
  });
}

async function markPaid(userId, debtId) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM debts WHERE id = $1 AND user_id = $2 AND archived_at IS NULL FOR UPDATE',
      [debtId, userId]
    );
    const debt = rows[0];
    if (!debt) throw httpError('Debt not found', ERROR_CODES.NOT_FOUND, 404);
    const remaining = Number(debt.amount) - Number(debt.paid);
    if (remaining > 0) {
      await debtPaymentModel.insert(client, { userId, debtId, amount: remaining, note: 'Marked paid' });
    }
    const updated = await debtModel.markPaid(client, debtId);
    return { ...updated, remaining: 0 };
  });
}

module.exports = {
  listDebts,
  createDebt,
  updateDebt,
  archiveDebt,
  listPayments,
  recordPayment,
  markPaid,
};