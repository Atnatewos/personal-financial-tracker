/**
 * @file apps/api/src/controllers/recurringBills.controller.js
 *
 * Recurring bills endpoints — scoped by req.userId.
 */

const recurringBillService = require('../services/recurringBill.service');
const { ok } = require('../utils/response');

async function list(req, res) {
  const days = req.query.days ? Number(req.query.days) : undefined;
  const data = days
    ? await recurringBillService.listDueSoon(req.userId, days)
    : await recurringBillService.listActive(req.userId);
  ok(res, data);
}

async function create(req, res) {
  ok(res, await recurringBillService.createBill(req.userId, req.body), 201);
}

async function update(req, res) {
  ok(res, await recurringBillService.updateBill(req.userId, Number(req.params.id), req.body));
}

async function remove(req, res) {
  ok(res, await recurringBillService.deleteBill(req.userId, Number(req.params.id)));
}

module.exports = { list, create, update, remove };