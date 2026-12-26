/**
 * @file apps/api/src/services/recurringBill.service.js
 *
 * Recurring bills business logic.
 */

const recurringBillModel = require('../models/recurringBill.model');
const { httpError } = require('../utils/response');
const { ERROR_CODES } = require('../config/constants');

async function listActive(userId) {
  return recurringBillModel.listActive(userId);
}

async function listDueSoon(userId, days = 7) {
  return recurringBillModel.listDueSoon(userId, days);
}

async function createBill(userId, input) {
  return recurringBillModel.create(userId, input);
}

async function updateBill(userId, id, patch) {
  const updated = await recurringBillModel.update(userId, id, patch);
  if (!updated) throw httpError('Bill not found', ERROR_CODES.NOT_FOUND, 404);
  return updated;
}

async function deleteBill(userId, id) {
  const ok = await recurringBillModel.deleteById(userId, id);
  if (!ok) throw httpError('Bill not found', ERROR_CODES.NOT_FOUND, 404);
  return { ok: true };
}

module.exports = {
  listActive,
  listDueSoon,
  createBill,
  updateBill,
  deleteBill,
};