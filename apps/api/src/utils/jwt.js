/**
 * Session token helpers (jose — no `jsonwebtoken` dependency).
 *
 * The token is signed with HS256 using the configured SESSION_SECRET and
 * stored in an httpOnly cookie. Payload is minimal: `sub` (user id) and `iat`/`exp`.
 */

const { SignJWT, jwtVerify } = require('jose');
const env = require('../config/env');

// jose requires the secret as Uint8Array
const secretKey = new TextEncoder().encode(env.auth.sessionSecret);

/**
 * Sign a session token for the singleton user.
 * @param {{ sub: string|number }} payload
 * @returns {Promise<string>}
 */
async function signSession(payload) {
  const now = Math.floor(Date.now() / 1000);
  const exp = now + env.auth.sessionTtlHours * 3600;

  return new SignJWT({ sub: String(payload.sub) })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(now)
    .setExpirationTime(exp)
    .sign(secretKey);
}

/**
 * Verify a session token. Returns the payload on success, null on failure.
 * @param {string} token
 * @returns {Promise<{ sub: string } | null>}
 */
async function verifySession(token) {
  try {
    const { payload } = await jwtVerify(token, secretKey);
    return { sub: payload.sub };
  } catch {
    return null;
  }
}

module.exports = { signSession, verifySession };