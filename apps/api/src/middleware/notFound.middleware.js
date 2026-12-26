/**
 * 404 handler for unmatched routes. Mounted after all routers.
 */

const { ERROR_CODES } = require('../config/constants');

/**
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
    code: ERROR_CODES.NOT_FOUND,
  });
}

module.exports = { notFoundHandler };