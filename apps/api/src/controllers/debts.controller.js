/**
 * @file apps/api/src/controllers/debts.controller.js
 */

const debtService = require('../services/debt.service');
const { ok } = require('../utils/response');

async function list(req, res) { ok(res, await debtService.listDebts(req.userId)); }
async function create(req, res) { ok(res, await debtService.createDebt(req.userId, req.body), 201); }
async function recordPayment(req, res) {
  ok(res, await debtService.recordPayment(req.userId, Number(req.params.id), req.body), 201);
}
async function markPaid(req, res) {
  ok(res, await debtService.markPaid(req.userId, Number(req.params.id)));
}

module.exports = { list, create, recordPayment, markPaid };