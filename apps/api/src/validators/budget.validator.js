/**
 * Budget input validators.
 */

const { isPositiveAmount } = require('@babi/shared/validators');

/**
 * @param {any} body
 */
function validateBudgetUpsert(body) {
  const errors = [];
  const categoryId = Number(body.categoryId);
  const monthlyCap = Number(body.monthlyCap);
  const warnThreshold = body.warnThreshold !== undefined ? Number(body.warnThreshold) : 0.9;

  if (!Number.isInteger(categoryId) || categoryId <= 0) errors.push('Invalid categoryId.');
  if (!isPositiveAmount(monthlyCap)) errors.push('Monthly cap must be positive.');
  if (!Number.isFinite(warnThreshold) || warnThreshold < 0 || warnThreshold > 1) {
    errors.push('warnThreshold must be between 0 and 1.');
  }

  return errors.length ? { errors } : { value: { categoryId, monthlyCap, warnThreshold } };
}

module.exports = { validateBudgetUpsert };