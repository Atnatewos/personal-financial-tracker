/**
 * @file apps/api/src/controllers/health.controller.js
 *
 * Health + readiness endpoint. Reports the runtime config health so
 * misconfigured deployments are diagnosable from a single GET.
 */

const env = require('../config/env');
const { ok } = require('../utils/response');
const { query } = require('../db/pool');

/**
 * GET /api/v1/health
 *
 * Returns 200 when ready, 503 when configuration is incomplete.
 * Exposes only non-secret facts (missing var *names*, not values).
 */
async function health(_req, res) {
  let dbStatus = 'unknown';
  try {
    await query('SELECT 1');
    dbStatus = 'ok';
  } catch (err) {
    dbStatus = 'error';
  }

  const payload = {
    service: 'babi-api',
    status: env.validation.ok && dbStatus === 'ok' ? 'ok' : 'degraded',
    nodeEnv: env.nodeEnv,
    config: {
      ok: env.validation.ok,
      missing: env.validation.missing,
    },
    database: dbStatus,
  };

  if (payload.status !== 'ok') {
    return res.status(503).json({ data: payload });
  }
  return ok(res, payload);
}

module.exports = { health };