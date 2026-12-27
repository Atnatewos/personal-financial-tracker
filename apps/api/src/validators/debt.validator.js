/**
 * Debt input validators.
 */

const { isPositiveAmount, isNonEmptyString } = require('@babi/shared/validators');
const { appConfig } = require('@babi/shared/config');
const { DEBT_TYPES } = require('../config/constants');

function validateCreateDebt(body) {
  const errors = [];
  const person = typeof body.person === 'string' ? body.person.trim() : '';
  const type = body.type;
  const amount = Number(body.amount);
  const dueDate = body.dueDate || null;
  const note = typeof body.note === 'string' ? body.note.trim() : '';

  if (!isNonEmptyString(person)) errors.push('Person name is required.');
  if (person.length > appConfig.limits.personNameMaxLength) errors.push('Name is too long.');
  if (!Object.values(DEBT_TYPES).includes(type)) errors.push('Invalid debt type.');
  if (!isPositiveAmount(amount)) errors.push('Amount must be positive.');
  if (note.length > appConfig.limits.noteMaxLength) errors.push('Note is too long.');

  let dueDateIso = null;
  if (dueDate) {
    const d = new Date(dueDate);
    if (Number.isNaN(d.getTime())) errors.push('Invalid due date.');
    else dueDateIso = d.toISOString().slice(0, 10);
  }

  return errors.length
    ? { errors }
    : { value: { person, type, amount, dueDate: dueDateIso, note } };
}

function validateUpdateDebt(body) {
  const errors = [];
  const patch = {};

  if (body.person !== undefined) {
    const person = typeof body.person === 'string' ? body.person.trim() : '';
    if (!isNonEmptyString(person)) errors.push('Person name is required.');
    else if (person.length > appConfig.limits.personNameMaxLength) errors.push('Name is too long.');
    else patch.person = person;
  }
  if (body.type !== undefined) {
    if (!Object.values(DEBT_TYPES).includes(body.type)) errors.push('Invalid debt type.');
    else patch.type = body.type;
  }
  if (body.amount !== undefined) {
    const amount = Number(body.amount);
    if (!isPositiveAmount(amount)) errors.push('Amount must be positive.');
    else patch.amount = amount;
  }
  if (body.dueDate !== undefined) {
    if (body.dueDate === null || body.dueDate === '') patch.dueDate = null;
    else {
      const d = new Date(body.dueDate);
      if (Number.isNaN(d.getTime())) errors.push('Invalid due date.');
      else patch.dueDate = d.toISOString().slice(0, 10);
    }
  }
  if (body.note !== undefined) {
    const note = typeof body.note === 'string' ? body.note.trim() : '';
    if (note.length > appConfig.limits.noteMaxLength) errors.push('Note is too long.');
    else patch.note = note;
  }

  return errors.length ? { errors } : { value: patch };
}

function validateDebtPayment(body) {
  const errors = [];
  const amount = Number(body.amount);
  const note = typeof body.note === 'string' ? body.note.trim() : '';

  if (!isPositiveAmount(amount)) errors.push('Amount must be positive.');
  if (note.length > appConfig.limits.noteMaxLength) errors.push('Note is too long.');

  return errors.length ? { errors } : { value: { amount, note } };
}

module.exports = { validateCreateDebt, validateUpdateDebt, validateDebtPayment };