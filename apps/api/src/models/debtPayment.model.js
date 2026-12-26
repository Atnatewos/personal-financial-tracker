/**
 * @file apps/api/src/models/debtPayment.model.js
 */

const { query } = require('../db/pool');

async function listByDebt(userId, debtId) {
  const { rows } = await query(
    'SELECT * FROM debt_payments WHERE user_id = $1 AND debt_id = $2 ORDER BY paid_at DESC, id DESC',
    [userId, debtId]
  );
  return rows;
}

async function insert(client, { userId, debtId, amount, note }) {
  const { rows } = await client.query(
    'INSERT INTO debt_payments (user_id, debt_id, amount, note) VALUES ($1, $2, $3, $4) RETURNING *',
    [userId, debtId, amount, note]
  );
  return rows[0];
}

module.exports = { listByDebt, insert };