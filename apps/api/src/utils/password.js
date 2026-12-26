/**
 * PIN hashing helpers (bcrypt).
 *
 * PINs are short (4 digits by default) — bcrypt with the configured round
 * count makes brute-force expensive. Rate limiting on the auth endpoints
 * (authMax) provides the second layer.
 */

const bcrypt = require('bcryptjs');
const env = require('../config/env');

/**
 * Hash a PIN.
 * @param {string} pin
 * @returns {Promise<string>}
 */
async function hashPin(pin) {
  return bcrypt.hash(pin, env.auth.pinHashRounds);
}

/**
 * Compare a plain PIN against a stored hash.
 * @param {string} pin
 * @param {string} hash
 * @returns {Promise<boolean>}
 */
async function verifyPin(pin, hash) {
  return bcrypt.compare(pin, hash);
}

module.exports = { hashPin, verifyPin };