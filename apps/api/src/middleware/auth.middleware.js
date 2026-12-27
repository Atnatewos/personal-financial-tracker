/**
 * @file apps/api/src/middleware/error.middleware.js
 *
 * Centralised error handler.
 */

const { ERROR_CODES } = require('../config/constants');
const env = require('../config/env');

/**
 * @param {Error & { status?: number, code?: string }} err
 */
function errorHandler(err, _req, res, _next) {
  const status = err.status || 500;
  const code = err.code || ERROR_CODES.INTERNAL_ERROR;

  // Log full detail on the server for any 5xx
  if (status >= 500) {
    // eslint-disable-next-line no-console
    console.error('[babi-api] request failed:', {
      status,
      code,
      message: err.message,
      stack: err.stack,
    });
  }

  // In production, hide internal 5xx messages unless they came from our own
  // httpError (which set a specific code + status).
  const message =
    status >= 500 && env.isProduction && code === ERROR_CODES.INTERNAL_ERROR
      ? 'Internal server error'
      : err.message;

  res.status(status).json({ error: message, code });
}

module.exports = { errorHandler };