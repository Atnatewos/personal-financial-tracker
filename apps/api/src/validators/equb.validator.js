/**
 * Equb input validators. Covers cycle creation/update (both modes),
 * member CRUD (group mode only), member payments, and payouts.
 */

const { isPositiveAmount, isNonEmptyString } = require('@babi/shared/validators');
const { appConfig } = require('@babi/shared/config');

const MODES = ['solo', 'group'];
const ROLES = ['admin', 'participant', 'both'];

function validateEqubCycle(body) {
  const errors = [];
  const name = typeof body.name === 'string' ? body.name.trim() : 'Weekly Equb';
  const weeklyAmount = Number(body.weeklyAmount);
  const totalWeeks = Number.parseInt(body.totalWeeks, 10);
  const nextPayoutDate = body.nextPayoutDate || null;
  const walletId = body.walletId !== undefined ? Number(body.walletId) : null;
  const mode = body.mode === 'group' ? 'group' : 'solo';
  const adminRole = ROLES.includes(body.adminRole) ? body.adminRole : 'both';
  const payoutCreatesIncome = Boolean(body.payoutCreatesIncome);
  const payoutWalletId = body.payoutWalletId !== undefined && body.payoutWalletId !== null
    ? Number(body.payoutWalletId) : null;
  const startDate = body.startDate || null;

  if (!isNonEmptyString(name)) errors.push('Cycle name is required.');
  if (name.length > appConfig.limits.equbNameMaxLength) errors.push('Name is too long.');
  if (!isPositiveAmount(weeklyAmount)) errors.push('Weekly amount must be positive.');
  if (weeklyAmount < appConfig.limits.equbWeeklyMin) errors.push(`Weekly amount must be at least ${appConfig.limits.equbWeeklyMin}.`);
  if (!Number.isInteger(totalWeeks) || totalWeeks <= 0) errors.push('Total weeks must be a positive integer.');
  if (totalWeeks > appConfig.limits.equbTotalWeeksMax) errors.push(`Total weeks cannot exceed ${appConfig.limits.equbTotalWeeksMax}.`);
  if (walletId !== null && (!Number.isInteger(walletId) || walletId <= 0)) errors.push('Invalid walletId.');
  if (payoutWalletId !== null && (!Number.isInteger(payoutWalletId) || payoutWalletId <= 0)) errors.push('Invalid payoutWalletId.');
  if (mode === 'group' && !payoutCreatesIncome && payoutWalletId !== null) {
    errors.push('payoutWalletId is only used when payoutCreatesIncome is true.');
  }

  let nextPayoutIso = null;
  if (nextPayoutDate) {
    const d = new Date(nextPayoutDate);
    if (Number.isNaN(d.getTime())) errors.push('Invalid payout date.');
    else nextPayoutIso = d.toISOString().slice(0, 10);
  }

  let startIso = null;
  if (startDate) {
    const d = new Date(startDate);
    if (Number.isNaN(d.getTime())) errors.push('Invalid start date.');
    else startIso = d.toISOString().slice(0, 10);
  }

  return errors.length
    ? { errors }
    : {
        value: {
          name, weeklyAmount, totalWeeks, nextPayoutDate: nextPayoutIso, walletId,
          mode, adminRole, payoutCreatesIncome, payoutWalletId, startDate: startIso,
        },
      };
}

function validateEqubUpdate(body) {
  const errors = [];
  const patch = {};
  if (body.name !== undefined) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!isNonEmptyString(name)) errors.push('Cycle name is required.');
    else if (name.length > appConfig.limits.equbNameMaxLength) errors.push('Name is too long.');
    else patch.name = name;
  }
  if (body.weeklyAmount !== undefined) {
    const v = Number(body.weeklyAmount);
    if (!isPositiveAmount(v) || v < appConfig.limits.equbWeeklyMin) errors.push('Weekly amount is invalid.');
    else patch.weeklyAmount = v;
  }
  if (body.totalWeeks !== undefined) {
    const v = Number.parseInt(body.totalWeeks, 10);
    if (!Number.isInteger(v) || v <= 0 || v > appConfig.limits.equbTotalWeeksMax) errors.push('Total weeks is invalid.');
    else patch.totalWeeks = v;
  }
  if (body.nextPayoutDate !== undefined) {
    if (body.nextPayoutDate === null || body.nextPayoutDate === '') patch.nextPayoutDate = null;
    else {
      const d = new Date(body.nextPayoutDate);
      if (Number.isNaN(d.getTime())) errors.push('Invalid payout date.');
      else patch.nextPayoutDate = d.toISOString().slice(0, 10);
    }
  }
  if (body.walletId !== undefined) {
    const v = Number(body.walletId);
    if (!Number.isInteger(v) || v <= 0) errors.push('Invalid walletId.');
    else patch.walletId = v;
  }
  if (body.isActive !== undefined) patch.isActive = Boolean(body.isActive);
  if (body.adminRole !== undefined) {
    if (!ROLES.includes(body.adminRole)) errors.push('Invalid adminRole.');
    else patch.adminRole = body.adminRole;
  }
  if (body.payoutCreatesIncome !== undefined) patch.payoutCreatesIncome = Boolean(body.payoutCreatesIncome);
  if (body.payoutWalletId !== undefined) {
    if (body.payoutWalletId === null || body.payoutWalletId === '') patch.payoutWalletId = null;
    else {
      const v = Number(body.payoutWalletId);
      if (!Number.isInteger(v) || v <= 0) errors.push('Invalid payoutWalletId.');
      else patch.payoutWalletId = v;
    }
  }
  if (body.startDate !== undefined) {
    if (body.startDate === null || body.startDate === '') patch.startDate = null;
    else {
      const d = new Date(body.startDate);
      if (Number.isNaN(d.getTime())) errors.push('Invalid start date.');
      else patch.startDate = d.toISOString().slice(0, 10);
    }
  }
  return errors.length ? { errors } : { value: patch };
}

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

function validateEqubMember(body) {
  const errors = [];
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const payoutWeek = Number.parseInt(body.payoutWeek, 10);

  if (!isNonEmptyString(name)) errors.push('Member name is required.');
  if (name.length > appConfig.limits.equbMemberNameMaxLength) errors.push('Member name is too long.');
  if (phone.length > appConfig.limits.equbMemberPhoneMaxLength) errors.push('Phone is too long.');
  if (!Number.isInteger(payoutWeek) || payoutWeek <= 0) errors.push('payoutWeek must be a positive integer.');

  return errors.length ? { errors } : { value: { name, phone, payoutWeek } };
}

function validateEqubMemberPayment(body) {
  const errors = [];
  const memberId = Number.parseInt(body.memberId, 10);
  const weekNo = Number.parseInt(body.weekNo, 10);
  const amount = Number(body.amount);
  const note = typeof body.note === 'string' ? body.note.trim() : '';

  if (!Number.isInteger(memberId) || memberId <= 0) errors.push('memberId is required.');
  if (!Number.isInteger(weekNo) || weekNo <= 0) errors.push('weekNo must be a positive integer.');
  if (!isPositiveAmount(amount)) errors.push('Amount must be positive.');
  if (note.length > appConfig.limits.noteMaxLength) errors.push('Note is too long.');

  return errors.length ? { errors } : { value: { memberId, weekNo, amount, note } };
}

function validateEqubPayout(body) {
  const errors = [];
  const weekNo = Number.parseInt(body.weekNo, 10);
  const memberId = Number.parseInt(body.memberId, 10);
  const amount = Number(body.amount);
  const note = typeof body.note === 'string' ? body.note.trim() : '';

  if (!Number.isInteger(weekNo) || weekNo <= 0) errors.push('weekNo must be a positive integer.');
  if (!Number.isInteger(memberId) || memberId <= 0) errors.push('memberId is required.');
  if (!isPositiveAmount(amount)) errors.push('Amount must be positive.');
  if (note.length > appConfig.limits.noteMaxLength) errors.push('Note is too long.');

  return errors.length ? { errors } : { value: { weekNo, memberId, amount, note } };
}

module.exports = {
  validateEqubCycle,
  validateEqubUpdate,
  validateEqubPayment,
  validateEqubMember,
  validateEqubMemberPayment,
  validateEqubPayout,
};