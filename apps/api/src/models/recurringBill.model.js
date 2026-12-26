/**
 * @file apps/api/src/models/recurringBill.model.js
 *
 * Recurring bill data access — scoped by user_id.
 * Bills are things like rent, phone, internet — paid monthly on a day.
 * `next_due_date` is a DATE the app maintains.
 */

const { query } = require('../db/pool');

/**
 * @param {number} userId
 */
async function listActive(userId) {
  const { rows } = await query(
    'SELECT * FROM recurring_bills WHERE user_id = $1 AND is_active = TRUE ORDER BY next_due_date',
    [userId]
  );
  return rows;
}

/**
 * Bills due within the next N days (used for the Home "due this week" strip).
 * @param {number} userId
 * @param {number} days
 */
async function listDueSoon(userId, days = 7) {
  const { rows } = await query(
    `SELECT * FROM recurring_bills
     WHERE user_id = $1
       AND is_active = TRUE
       AND next_due_date <= CURRENT_DATE + ($2::int) * INTERVAL '1 day'
     ORDER BY next_due_date`,
    [userId, days]
  );
  return rows;
}

/**
 * @param {number} userId
 * @param {number} id
 */
async function findById(userId, id) {
  const { rows } = await query(
    'SELECT * FROM recurring_bills WHERE user_id = $1 AND id = $2',
    [userId, id]
  );
  return rows[0] || null;
}

/**
 * @param {number} userId
 * @param {{ name: string, amount: number, categoryId: number|null, dayOfMonth: number, nextDueDate: string }} input
 */
async function create(userId, { name, amount, categoryId, dayOfMonth, nextDueDate }) {
  const { rows } = await query(
    `INSERT INTO recurring_bills (user_id, name, amount, category_id, day_of_month, next_due_date)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [userId, name, amount, categoryId, dayOfMonth, nextDueDate]
  );
  return rows[0];
}

/**
 * Update a bill (name / amount / day / next_due_date / is_active).
 * @param {number} userId
 * @param {number} id
 * @param {object} patch
 */
async function update(userId, id, patch) {
  const fields = [];
  const params = [];
  let idx = 1;
  for (const [k, col] of [
    ['name', 'name'],
    ['amount', 'amount'],
    ['categoryId', 'category_id'],
    ['dayOfMonth', 'day_of_month'],
    ['nextDueDate', 'next_due_date'],
    ['isActive', 'is_active'],
  ]) {
    if (patch[k] !== undefined) {
      fields.push(`${col} = $${idx++}`);
      params.push(patch[k]);
    }
  }
  if (fields.length === 0) return findById(userId, id);
  params.push(userId, id);
  const { rows } = await query(
    `UPDATE recurring_bills SET ${fields.join(', ')}
     WHERE user_id = $${idx++} AND id = $${idx} RETURNING *`,
    params
  );
  return rows[0] || null;
}

/**
 * @param {number} userId
 * @param {number} id
 */
async function deleteById(userId, id) {
  const { rowCount } = await query(
    'DELETE FROM recurring_bills WHERE user_id = $1 AND id = $2',
    [userId, id]
  );
  return rowCount > 0;
}

module.exports = {
  listActive,
  listDueSoon,
  findById,
  create,
  update,
  deleteById,
};