/**
 * @file apps/api/src/middleware/auth.middleware.js
 *
 * Session auth middleware — unchanged, just documents that `req.userId` is
 * now a real multi-user id.
 */

const { verifySession } = require('../utils/jwt');
const { SESSION_COOKIE_NAME, ERROR_CODES } = require('../config/constants');
const { httpError } = require('../utils/response');

async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies && req.cookies[SESSION_COOKIE_NAME];
    if (!token) return next(httpError('Not signed in', ERROR_CODES.UNAUTHORIZED, 401));
    const payload = await verifySession(token);
    if (!payload) return next(httpError('Session expired', ERROR_CODES.UNAUTHORIZED, 401));
    req.userId = Number(payload.sub);
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = { requireAuth };