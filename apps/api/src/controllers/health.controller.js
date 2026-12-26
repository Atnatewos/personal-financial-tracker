/**
 * Health check controller.
 */

const { ok } = require('../utils/response');

function health(_req, res) {
  ok(res, { status: 'ok', service: 'babi-api' });
}

module.exports = { health };