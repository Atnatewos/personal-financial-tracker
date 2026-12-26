/**
 * Wrap an async Express route handler so rejected promises reach the error
 * middleware instead of hanging the request.
 *
 * Usage: router.get('/', asyncHandler(async (req, res) => { ... }))
 *
 * @param {import('express').RequestHandler} fn
 * @returns {import('express').RequestHandler}
 */
function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;