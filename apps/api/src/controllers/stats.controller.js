/**
 * @file apps/api/src/controllers/stats.controller.js
 */

const statsService = require('../services/stats.service');
const { ok } = require('../utils/response');

async function monthly(req, res) { ok(res, await statsService.getMonthlyStats(req.userId)); }

module.exports = { monthly };