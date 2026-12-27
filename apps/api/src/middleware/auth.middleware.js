/**
 * @file apps/api/src/middleware/auth.middleware.js
 *
 * Session auth middleware. Reads the `babi_session` cookie, verifies the JWT
 * via jose, and attaches `req.userId` for downstream handlers.
 *
 * On any failure it forwards a `httpError` to the error middleware so the
 * response shape stays consistent (`{ error, code }`).
 */

const { verifySession } = require('../utils/jwt');
const { SESSION_COOKIE_NAME, ERROR_CODES } = require('../config/constants');
const { httpError } = require('../utils/response');

/**
 * Require an authenticated session. Sets `req.userId` on success.
 * @param {import('express').Request} req
 * @param {import('express').Response} _res
 * @param {import('express').NextFunction} next
 */
async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies && req.cookies[SESSION_COOKIE_NAME];
    if (!token) {
      return next(httpError('Not signed in', ERROR_CODES.UNAUTHORIZED, 401));
    }
    const payload = await verifySession(token);
    if (!payload) {
      return next(httpError('Session expired', ERROR_CODES.UNAUTHORIZED, 401));
    }
    req.userId = Number(payload.sub);
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = { requireAuth };