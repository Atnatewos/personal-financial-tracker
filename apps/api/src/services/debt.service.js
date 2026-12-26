/**
 * @file apps/api/src/services/debt.service.js
 */

const debtModel = require('../models/debt.model');
const debtPaymentModel = require('../models/debtPayment.model');
const { withTransaction } = require('../db/pool');
const { httpError } = require('../utils/response');
const { ERROR_CODES } = require('../config/constants');

async function listDebts(userId) {
  const debts = await debtModel.list(userId);
  return debts.map((d) => ({ ...d, remaining: Number(d.amount) - Number(d.paid) }));
}

async function createDebt(userId, input) {
  return debtModel.create(userId, input);
}

async function recordPayment(userId, debtId, payment) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM debts WHERE id = $1 AND user_id = $2 FOR UPDATE',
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
      'SELECT * FROM debts WHERE id = $1 AND user_id = $2 FOR UPDATE',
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

module.exports = { listDebts, createDebt, recordPayment, markPaid };