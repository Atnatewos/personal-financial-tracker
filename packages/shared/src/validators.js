/**
 * @file packages/shared/src/validators.js
 *
 * Dependency-free validators shared by API + web.
 */

const { appConfig } = require('./config/app');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+0-9][0-9\s\-()]{6,19}$/;

function isPositiveAmount(value) {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 && num <= appConfig.limits.amountMax;
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidPin(value) {
  return (
    typeof value === 'string' &&
    /^\d+$/.test(value) &&
    value.length === appConfig.limits.pinLength
  );
}

function isValidEmail(value) {
  return typeof value === 'string' && EMAIL_RE.test(value.trim());
}

function isValidPhone(value) {
  return typeof value === 'string' && PHONE_RE.test(value.trim());
}

function isValidPassword(value) {
  if (typeof value !== 'string') return false;
  return (
    value.length >= appConfig.limits.passwordMinLength &&
    value.length <= appConfig.limits.passwordMaxLength
  );
}

/**
 * Split a combined identifier (email OR phone) into `{ email, phone }`.
 * Returns both fields; caller picks whichever is non-null.
 * @param {string} value
 * @returns {{ email: string|null, phone: string|null }}
 */
function splitIdentifier(value) {
  const trimmed = (value || '').trim();
  if (!trimmed) return { email: null, phone: null };
  if (trimmed.includes('@')) return { email: trimmed, phone: null };
  return { email: null, phone: trimmed };
}

module.exports = {
  isPositiveAmount,
  isNonEmptyString,
  isValidPin,
  isValidEmail,
  isValidPhone,
  isValidPassword,
  splitIdentifier,
};