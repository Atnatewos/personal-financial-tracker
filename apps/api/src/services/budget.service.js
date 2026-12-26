/**
 * @file apps/api/src/services/budget.service.js
 */

const budgetModel = require('../models/budget.model');

async function listBudgets(userId) {
  return budgetModel.listAll(userId);
}

async function upsertBudget(userId, input) {
  return budgetModel.upsert(userId, input);
}

module.exports = { listBudgets, upsertBudget };