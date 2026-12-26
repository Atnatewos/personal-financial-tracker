/**
 * Equb input validators.
 */

const { isPositiveAmount, isNonEmptyString } = require('@babi/shared/validators');
const { appConfig } = require('@babi/shared/config');

/**
 * Validate a cycle creation/update.
 * @param {any} body
 */
function validateEqubCycle(body) {
  const errors = [];
  const name = typeof body.name === 'string' ? body.name.trim() : 'Weekly Equb';
  const weeklyAmount = Number(body.weeklyAmount);
  const totalWeeks = Number.parseInt(body.totalWeeks, 10);
  const nextPayoutDate = body.nextPayoutDate || null;
  const walletId = body.walletId !== undefined ? Number(body.walletId) : null;

  if (!isNonEmptyString(name)) errors.push('Cycle name is required.');
  if (!isPositiveAmount(weeklyAmount)) errors.push('Weekly amount must be positive.');
  if (!Number.isInteger(totalWeeks) || totalWeeks <= 0) errors.push('Total weeks must be a positive integer.');
  if (walletId !== null && (!Number.isInteger(walletId) || walletId <= 0)) errors.push('Invalid walletId.');

  let nextPayoutIso = null;
  if (nextPayoutDate) {
    const d = new Date(nextPayoutDate);
    if (Number.isNaN(d.getTime())) errors.push('Invalid payout date.');
    else nextPayoutIso = d.toISOString().slice(0, 10);
  }

  return errors.length
    ? { errors }
    : {
        value: {
          name,
          weeklyAmount,
          totalWeeks,
          nextPayoutDate: nextPayoutIso,
          walletId,
        },
      };
}

/**
 * Validate a payment record.
 * @param {any} body
 */
function validateEqubPayment(body) {
  const errors = [];
  const weekNo = Number.parseInt(body.weekNo, 10);
  const amount = body.amount !== undefined ? Number(body.amount) : undefined;
  const walletId = Number(body.walletId);
  const note = typeof body.note === 'string' ? body.note.trim() : '';

  if (!Number.isInteger(weekNo) || weekNo <= 0) errors.push('weekNo must be a positive integer.');
  if (amount !== undefined && !isPositiveAmount(amount)) errors.push('Amount must be positive.');
  if (!Number.isInteger(walletId) || walletId <= 0) errors.push('Invalid walletId.');
  if (note.length > appConfig.limits.noteMaxLength) errors.push('Note is too long.');

  return errors.length ? { errors } : { value: { weekNo, amount, walletId, note } };
}

module.exports = { validateEqubCycle, validateEqubPayment };