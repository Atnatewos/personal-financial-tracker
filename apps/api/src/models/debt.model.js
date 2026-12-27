/**
 * @file apps/api/src/models/debt.model.js
 *
 * Debt data access. Supports full CRUD on active debts, soft-archive via
 * `archived_at`, and payment-history joins.
 */

const { query } = require('../db/pool');

/**
 * List active debts with computed `remaining` and payment count.
 * @param {number} userId
 * @param {{ includeArchived?: boolean }} [options]
 */
async function list(userId, options = {}) {
  const where = ['user_id = $1'];
  if (!options.includeArchived) where.push('archived_at IS NULL');
  const { rows } = await query(
    `SELECT d.*,
            (d.amount - d.paid) AS remaining,
            (SELECT COUNT(*)::int FROM debt_payments p WHERE p.debt_id = d.id) AS payment_count
     FROM debts d
     WHERE ${where.join(' AND ')}
     ORDER BY (d.paid >= d.amount) ASC, d.due_date NULLS LAST, d.id DESC`,
    [userId]
  );
  return rows;
}

async function findById(userId, id) {
  const { rows } = await query(
    'SELECT * FROM debts WHERE user_id = $1 AND id = $2 AND archived_at IS NULL',
    [userId, id]
  );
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

/**
 * Update an active debt's editable fields. `paid` is intentionally not
 * editable here — use the payments endpoints for that.
 */
async function updateById(userId, id, patch) {
  const { rows } = await query(
    `UPDATE debts
        SET person = COALESCE($3, person),
            type = COALESCE($4, type),
            amount = COALESCE($5, amount),
            due_date = COALESCE($6, due_date),
            note = COALESCE($7, note)
      WHERE user_id = $1 AND id = $2 AND archived_at IS NULL
      RETURNING *`,
    [userId, id, patch.person ?? null, patch.type ?? null,
     patch.amount ?? null, patch.dueDate ?? null, patch.note ?? null]
  );
  return rows[0] || null;
}

/**
 * Soft-archive a debt. `archived_at` is used instead of hard delete so
 * payment history remains queryable for audit.
 */
async function archive(userId, id) {
  const { rows } = await query(
    `UPDATE debts SET archived_at = NOW()
      WHERE user_id = $1 AND id = $2 AND archived_at IS NULL
      RETURNING *`,
    [userId, id]
  );
  return rows[0] || null;
}

async function adjustPaid(client, debtId, delta) {
  const { rows } = await client.query(
    'UPDATE debts SET paid = LEAST(amount, GREATEST(0, paid + $1)) WHERE id = $2 RETURNING *',
    [delta, debtId]
  );
  return rows[0] || null;
}

async function markPaid(client, debtId) {
  const { rows } = await client.query(
    'UPDATE debts SET paid = amount WHERE id = $1 RETURNING *',
    [debtId]
  );
  return rows[0] || null;
}

module.exports = { list, findById, create, updateById, archive, adjustPaid, markPaid };