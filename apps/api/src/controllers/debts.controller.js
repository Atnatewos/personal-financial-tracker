/**
 * @file apps/api/src/controllers/debts.controller.js
 */

const debtService = require('../services/debt.service');
const { ok } = require('../utils/response');

async function list(req, res) { ok(res, await debtService.listDebts(req.userId)); }
async function create(req, res) { ok(res, await debtService.createDebt(req.userId, req.body), 201); }
async function update(req, res) {
  ok(res, await debtService.updateDebt(req.userId, Number(req.params.id), req.body));
}
async function remove(req, res) {
  ok(res, await debtService.archiveDebt(req.userId, Number(req.params.id)));
}
async function listPayments(req, res) {
  ok(res, await debtService.listPayments(req.userId, Number(req.params.id)));
}
async function recordPayment(req, res) {
  ok(res, await debtService.recordPayment(req.userId, Number(req.params.id), req.body), 201);
}
async function markPaid(req, res) {
  ok(res, await debtService.markPaid(req.userId, Number(req.params.id)));
}

module.exports = { list, create, update, remove, listPayments, recordPayment, markPaid };