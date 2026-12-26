/**
 * Centralised error handler. Mounted last.
 *
 * Converts thrown errors into the API's consistent JSON shape:
 *   { error: string, code: string }
 *
 * - Errors with `err.status` set (from httpError) use that status.
 * - Unknown errors fall back to 500, and the message is hidden in production.
 */

const { ERROR_CODES } = require('../config/constants');
const env = require('../config/env');

/**
 * Express identifies the error handler by its four-argument signature.
 * @param {Error & { status?: number, code?: string }} err
 * @param {import('express').Request} _req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  const status = err.status || 500;
  const code = err.code || ERROR_CODES.INTERNAL_ERROR;
  const message =
    status >= 500 && env.isProduction ? 'Internal server error' : err.message;

  if (status >= 500) {
    // eslint-disable-next-line no-console
    console.error('[babi-api] unhandled error:', err);
  }

  res.status(status).json({ error: message, code });
}

module.exports = { errorHandler };