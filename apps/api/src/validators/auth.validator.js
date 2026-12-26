/**
 * @file apps/api/src/validators/auth.validator.js
 *
 * Auth input validators — register, login, change password, PIN.
 */

const { appConfig } = require('@babi/shared/config');
const { isValidPin } = require('@babi/shared/validators');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+0-9][0-9\s\-()]{6,19}$/;

function validatePassword(pw) {
  if (typeof pw !== 'string' || pw.length < 8) return 'Password must be at least 8 characters.';
  if (pw.length > 128) return 'Password is too long.';
  return null;
}

/**
 * @param {any} body
 */
function validateRegister(body) {
  const errors = [];
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (name.length < 2) errors.push('Name is required (at least 2 characters).');
  if (name.length > appConfig.limits.personNameMaxLength) errors.push('Name is too long.');
  if (!email && !phone) errors.push('Enter an email or a phone number.');
  if (email && !EMAIL_RE.test(email)) errors.push('Enter a valid email.');
  if (phone && !PHONE_RE.test(phone)) errors.push('Enter a valid phone number.');
  const pwErr = validatePassword(password);
  if (pwErr) errors.push(pwErr);

  return errors.length
    ? { errors }
    : { value: { name, email: email || null, phone: phone || null, password } };
}

/**
 * @param {any} body
 */
function validateLogin(body) {
  const errors = [];
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email && !phone) errors.push('Enter an email or a phone number.');
  if (!password) errors.push('Password is required.');

  return errors.length
    ? { errors }
    : { value: { email: email || null, phone: phone || null, password } };
}

/**
 * @param {any} body
 */
function validateChangePassword(body) {
  const errors = [];
  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
  if (!currentPassword) errors.push('Current password is required.');
  const pwErr = validatePassword(newPassword);
  if (pwErr) errors.push(pwErr);
  if (currentPassword && newPassword && currentPassword === newPassword) {
    errors.push('New password must be different.');
  }
  return errors.length ? { errors } : { value: { currentPassword, newPassword } };
}

/**
 * @param {any} body
 */
function validateSetPin(body) {
  const errors = [];
  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const pin = typeof body.pin === 'string' ? body.pin : '';
  if (!currentPassword) errors.push('Current password is required.');
  if (!isValidPin(pin)) errors.push(`PIN must be ${appConfig.limits.pinLength} digits.`);
  return errors.length ? { errors } : { value: { currentPassword, pin } };
}

/**
 * @param {any} body
 */
function validateVerifyPin(body) {
  const errors = [];
  const pin = typeof body.pin === 'string' ? body.pin : '';
  if (!isValidPin(pin)) errors.push(`PIN must be ${appConfig.limits.pinLength} digits.`);
  return errors.length ? { errors } : { value: { pin } };
}

module.exports = {
  validateRegister,
  validateLogin,
  validateChangePassword,
  validateSetPin,
  validateVerifyPin,
};