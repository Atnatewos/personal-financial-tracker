/**
 * @file apps/api/src/controllers/equb.controller.js
 */

const equbService = require('../services/equb.service');
const { ok } = require('../utils/response');

async function list(req, res) { ok(res, await equbService.listActiveCycles(req.userId)); }
async function create(req, res) { ok(res, await equbService.createCycle(req.userId, req.body), 201); }
async function recordPayment(req, res) {
  ok(res, await equbService.recordPayment(req.userId, Number(req.params.id), req.body), 201);
}

module.exports = { list, create, recordPayment };