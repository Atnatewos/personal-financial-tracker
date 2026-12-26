/**
 * @file apps/api/src/models/wallet.model.js
 *
 * Wallet data access — scoped by user_id.
 */

const { query } = require('../db/pool');

async function list(userId, includeArchived = false) {
  const sql = includeArchived
    ? 'SELECT * FROM wallets WHERE user_id = $1 ORDER BY sort_order, id'
    : 'SELECT * FROM wallets WHERE user_id = $1 AND is_archived = FALSE ORDER BY sort_order, id';
  const { rows } = await query(sql, [userId]);
  return rows;
}

async function findById(userId, id) {
  const { rows } = await query('SELECT * FROM wallets WHERE user_id = $1 AND id = $2', [userId, id]);
  return rows[0] || null;
}

async function create(userId, { name, color, icon, initialBalance }) {
  const { rows } = await query(
    `INSERT INTO wallets (user_id, name, color, icon, initial_balance, balance)
     VALUES ($1, $2, $3, $4, $5, $5)
     RETURNING *`,
    [userId, name, color, icon, initialBalance]
  );
  return rows[0];
}

async function update(userId, id, patch) {
  const fields = [];
  const params = [];
  let idx = 1;
  for (const [k, col] of [
    ['name', 'name'],
    ['color', 'color'],
    ['icon', 'icon'],
    ['isArchived', 'is_archived'],
  ]) {
    if (patch[k] !== undefined) {
      fields.push(`${col} = $${idx++}`);
      params.push(patch[k]);
    }
  }
  if (fields.length === 0) return findById(userId, id);
  params.push(userId, id);
  const { rows } = await query(
    `UPDATE wallets SET ${fields.join(', ')} WHERE user_id = $${idx++} AND id = $${idx} RETURNING *`,
    params
  );
  return rows[0] || null;
}

/**
 * Adjust balance inside an existing transaction client.
 * Ownership already verified by the caller (transaction.service.js).
 */
async function adjustBalance(client, id, delta) {
  const { rows } = await client.query(
    'UPDATE wallets SET balance = balance + $1 WHERE id = $2 RETURNING balance',
    [delta, id]
  );
  return rows[0] ? rows[0].balance : null;
}

module.exports = { list, findById, create, update, adjustBalance };