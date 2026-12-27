/**
 * @file apps/api/src/models/transaction.model.js
 */

const { query } = require('../db/pool');

async function insert(client, data) {
  const { rows } = await client.query(
    `INSERT INTO transactions
       (user_id, type, amount, wallet_id, to_wallet_id, category_id, note, occurred_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8::timestamptz, NOW()))
     RETURNING *`,
    [
      data.userId,
      data.type,
      data.amount,
      data.walletId,
      data.toWalletId,
      data.categoryId,
      data.note,
      data.occurredAt,
    ]
  );
  return rows[0];
}

/**
 * Replace a transaction's mutable fields in-place. Used by the update
 * service after the original wallet effects have been reversed.
 * @param {import('pg').PoolClient} client
 * @param {number} id
 * @param {object} data
 */
async function updateById(client, id, data) {
  const { rows } = await client.query(
    `UPDATE transactions
        SET type = $1,
            amount = $2,
            wallet_id = $3,
            to_wallet_id = $4,
            category_id = $5,
            note = $6,
            occurred_at = COALESCE($7::timestamptz, occurred_at)
      WHERE id = $8
      RETURNING *`,
    [
      data.type,
      data.amount,
      data.walletId,
      data.toWalletId,
      data.categoryId,
      data.note,
      data.occurredAt,
      id,
    ]
  );
  return rows[0];
}

async function list(userId, filters = {}) {
  const where = ['t.user_id = $1'];
  const params = [userId];
  let idx = 2;

  if (filters.type) { where.push(`t.type = $${idx++}`); params.push(filters.type); }
  if (filters.categoryId) { where.push(`t.category_id = $${idx++}`); params.push(filters.categoryId); }
  if (filters.walletId) { where.push(`(t.wallet_id = $${idx} OR t.to_wallet_id = $${idx})`); params.push(filters.walletId); idx++; }
  if (filters.from) { where.push(`t.occurred_at >= $${idx++}`); params.push(filters.from); }
  if (filters.to) { where.push(`t.occurred_at < $${idx++}`); params.push(filters.to); }
  if (filters.q) { where.push(`t.note ILIKE $${idx++}`); params.push(`%${filters.q}%`); }

  const limit = Math.min(Number(filters.limit) || 100, 500);
  const offset = Number(filters.offset) || 0;

  const sql = `
    SELECT t.*, c.key AS category_key, c.label AS category_label,
           w.name AS wallet_name, tw.name AS to_wallet_name
    FROM transactions t
    LEFT JOIN categories c ON c.id = t.category_id
    LEFT JOIN wallets w ON w.id = t.wallet_id
    LEFT JOIN wallets tw ON tw.id = t.to_wallet_id
    WHERE ${where.join(' AND ')}
    ORDER BY t.occurred_at DESC, t.id DESC
    LIMIT $${idx++} OFFSET $${idx++}
  `;
  params.push(limit, offset);
  const { rows } = await query(sql, params);
  return rows;
}

async function findById(userId, id) {
  const { rows } = await query('SELECT * FROM transactions WHERE user_id = $1 AND id = $2', [userId, id]);
  return rows[0] || null;
}

async function deleteById(client, id) {
  await client.query('DELETE FROM transactions WHERE id = $1', [id]);
}

module.exports = { insert, updateById, list, findById, deleteById };