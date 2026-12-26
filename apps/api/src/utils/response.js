/**
 * Consistent API response helpers.
 *
 * Success: { data: ... }          (status 200 unless specified)
 * Failure: thrown as an Error with `status` and `code`; the error middleware
 *          converts it to { error, code }.
 */

const { ERROR_CODES } = require('../config/constants');

/**
 * Send a JSON success response.
 * @param {import('express').Response} res
 * @param {unknown} data
 * @param {number} [status=200]
 */
function ok(res, data, status = 200) {
  res.status(status).json({ data });
}

/**
 * Send a JSON error response directly (rarely needed — prefer throwing).
 * @param {import('express').Response} res
 * @param {string} message
 * @param {string} [code]
 * @param {number} [status=400]
 */
function fail(res, message, code = ERROR_CODES.VALIDATION_ERROR, status = 400) {
  res.status(status).json({ error: message, code });
}

/**
 * Create an Error with HTTP metadata attached — throw this from services.
 * @param {string} message
 * @param {string} [code]
 * @param {number} [status=400]
 * @returns {Error}
 */
function httpError(message, code = ERROR_CODES.VALIDATION_ERROR, status = 400) {
  const err = new Error(message);
  err.code = code;
  err.status = status;
  return err;
}

module.exports = { ok, fail, httpError };