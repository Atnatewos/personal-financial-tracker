/**
 * Validation middleware factory.
 *
 * Wraps a validator function `(input) => { value?, errors? }`. On success it
 * replaces `req.body` with the cleaned value; on failure it responds 400 with
 * a JSON validation error payload.
 */

const { ERROR_CODES } = require('../config/constants');
const { httpError } = require('../utils/response');

/**
 * @param {(body: any) => { value?: any, errors?: string[] }} validator
 * @returns {import('express').RequestHandler}
 */
function validate(validator) {
  return function runValidation(req, _res, next) {
    const result = validator(req.body || {});
    if (result.errors && result.errors.length > 0) {
      return next(httpError(result.errors.join(' '), ERROR_CODES.VALIDATION_ERROR, 400));
    }
    req.body = result.value || {};
    return next();
  };
}

module.exports = { validate };