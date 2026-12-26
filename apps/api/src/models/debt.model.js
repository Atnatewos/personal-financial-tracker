/**
 * @file apps/api/src/models/debt.model.js
 */

const { query } = require('../db/pool');

async function list(userId) {
  const { rows } = await query('SELECT * FROM debts WHERE user_id = $1 ORDER BY id DESC', [userId]);
  return rows;
}

async function findById(userId, id) {
  const { rows } = await query('SELECT * FROM debts WHERE user_id = $1 AND id = $2', [userId, id]);
  return rows[0] || null;
}

async function create(userId, { person, type, amount, dueDate, note }) {
  const { rows } = await query(
    `INSERT INTO debts (user_id, person, type, amount, due_date, note)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [userId, person, type, amount, dueDate, note]
  );
  return rows[0];
}

async function adjustPaid(client, debtId, delta) {
  const { rows } = await client.query(
    'UPDATE debts SET paid = LEAST(amount, GREATEST(0, paid + $1)) WHERE id = $2 RETURNING *',
    [delta, debtId]
  );
  return rows[0] || null;
}

async function markPaid(client, debtId) {
  const { rows } = await client.query('UPDATE debts SET paid = amount WHERE id = $1 RETURNING *', [debtId]);
  return rows[0] || null;
}

module.exports = { list, findById, create, adjustPaid, markPaid };