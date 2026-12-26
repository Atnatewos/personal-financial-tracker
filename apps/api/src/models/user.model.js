/**
 * @file apps/api/src/models/user.model.js
 *
 * User data access — now multi-user.
 * Methods take a user id where relevant; `create` returns the new row.
 */

const { query } = require('../db/pool');

const USER_PUBLIC_COLS = 'id, name, email, phone, language, theme, is_active';

/**
 * Find a user by id. Returns the full row (including hash) — for internal use.
 * @param {number} id
 */
async function findById(id) {
  const { rows } = await query('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0] || null;
}

/**
 * Find a user by email or phone (login).
 * @param {{ email?: string, phone?: string }} identifier
 */
async function findByIdentifier({ email, phone }) {
  if (email) {
    const { rows } = await query('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [email]);
    return rows[0] || null;
  }
  if (phone) {
    const { rows } = await query('SELECT * FROM users WHERE phone = $1', [phone]);
    return rows[0] || null;
  }
  return null;
}

/**
 * Create a new user. Caller must pass at least email or phone + passwordHash.
 * @param {{ name: string, email: string|null, phone: string|null, passwordHash: string }} input
 */
async function create({ name, email, phone, passwordHash }) {
  const { rows } = await query(
    `INSERT INTO users (name, email, phone, password_hash, language, theme)
     VALUES ($1, $2, $3, $4, 'en', 'dark')
     RETURNING ${USER_PUBLIC_COLS}`,
    [name, email, phone, passwordHash]
  );
  return rows[0];
}

/**
 * Update the user's PIN hash (app-lock).
 * @param {number} userId
 * @param {string} pinHash
 */
async function updatePinHash(userId, pinHash) {
  await query('UPDATE users SET pin_hash = $1 WHERE id = $2', [pinHash, userId]);
}

/**
 * Update password hash (change password).
 * @param {number} userId
 * @param {string} passwordHash
 */
async function updatePasswordHash(userId, passwordHash) {
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, userId]);
}

/**
 * Update preferences (language, theme).
 * @param {number} userId
 * @param {{ language?: string, theme?: string }} patch
 */
async function updatePreferences(userId, patch) {
  const fields = [];
  const params = [];
  let idx = 1;
  if (patch.language !== undefined) {
    fields.push(`language = $${idx++}`);
    params.push(patch.language);
  }
  if (patch.theme !== undefined) {
    fields.push(`theme = $${idx++}`);
    params.push(patch.theme);
  }
  if (fields.length === 0) return;
  params.push(userId);
  await query(`UPDATE users SET ${fields.join(', ')} WHERE id = $${idx}`, params);
}

/**
 * Public projection of a user row (strips hashes).
 * @param {object} row
 */
function toPublic(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    language: row.language,
    theme: row.theme,
  };
}

module.exports = {
  findById,
  findByIdentifier,
  create,
  updatePinHash,
  updatePasswordHash,
  updatePreferences,
  toPublic,
};