/**
 * @file apps/api/src/validators/recurringBill.validator.js
 *
 * Recurring bill input validators.
 */

const { isPositiveAmount, isNonEmptyString } = require('@babi/shared/validators');
const { appConfig } = require('@babi/shared/config');

/**
 * Validate a create-bill body.
 * @param {any} body
 */
function validateCreateBill(body) {
  const errors = [];
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const amount = Number(body.amount);
  const dayOfMonth = Number.parseInt(body.dayOfMonth, 10);
  const nextDueDate = body.nextDueDate || null;
  const categoryId = body.categoryId !== undefined ? Number(body.categoryId) : null;

  if (!isNonEmptyString(name)) errors.push('Bill name is required.');
  if (name.length > appConfig.limits.personNameMaxLength) errors.push('Bill name is too long.');
  if (!isPositiveAmount(amount)) errors.push('Amount must be positive.');
  if (!Number.isInteger(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 31) {
    errors.push('Day must be between 1 and 31.');
  }
  if (categoryId !== null && (!Number.isInteger(categoryId) || categoryId <= 0)) {
    errors.push('Invalid categoryId.');
  }

  let nextDueIso;
  if (nextDueDate) {
    const d = new Date(nextDueDate);
    if (Number.isNaN(d.getTime())) errors.push('Invalid next due date.');
    else nextDueIso = d.toISOString().slice(0, 10);
  } else {
    // Default next due: this month (or next) on `dayOfMonth`
    const now = new Date();
    const candidate = new Date(now.getFullYear(), now.getMonth(), dayOfMonth);
    if (candidate < now) candidate.setMonth(candidate.getMonth() + 1);
    nextDueIso = candidate.toISOString().slice(0, 10);
  }

  return errors.length
    ? { errors }
    : { value: { name, amount, dayOfMonth, nextDueDate: nextDueIso, categoryId } };
}

/**
 * Validate a patch body (partial updates allowed).
 * @param {any} body
 */
function validateUpdateBill(body) {
  const errors = [];
  const patch = {};
  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (!isNonEmptyString(name)) errors.push('Bill name is required.');
    patch.name = name;
  }
  if (body.amount !== undefined) {
    const amount = Number(body.amount);
    if (!isPositiveAmount(amount)) errors.push('Amount must be positive.');
    patch.amount = amount;
  }
  if (body.dayOfMonth !== undefined) {
    const day = Number.parseInt(body.dayOfMonth, 10);
    if (!Number.isInteger(day) || day < 1 || day > 31) errors.push('Day must be 1–31.');
    patch.dayOfMonth = day;
  }
  if (body.nextDueDate !== undefined) {
    const d = new Date(body.nextDueDate);
    if (Number.isNaN(d.getTime())) errors.push('Invalid next due date.');
    patch.nextDueDate = d.toISOString().slice(0, 10);
  }
  if (body.isActive !== undefined) patch.isActive = Boolean(body.isActive);

  return errors.length ? { errors } : { value: patch };
}

module.exports = { validateCreateBill, validateUpdateBill };