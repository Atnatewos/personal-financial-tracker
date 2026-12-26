/**
 * @file apps/api/src/controllers/budgets.controller.js
 */

const budgetService = require('../services/budget.service');
const { ok } = require('../utils/response');

async function list(req, res) { ok(res, await budgetService.listBudgets(req.userId)); }
async function upsert(req, res) { ok(res, await budgetService.upsertBudget(req.userId, req.body)); }

module.exports = { list, upsert };