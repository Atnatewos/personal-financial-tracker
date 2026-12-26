/**
 * @file apps/api/src/models/budget.model.js
 */

const { query } = require('../db/pool');

async function listAll(userId) {
  const { rows } = await query(
    `SELECT b.*, c.key AS category_key, c.label AS category_label,
            c.icon AS category_icon, c.color AS category_color
     FROM budgets b
     JOIN categories c ON c.id = b.category_id
     WHERE b.user_id = $1
     ORDER BY c.sort_order`,
    [userId]
  );
  return rows;
}

async function findByCategory(userId, categoryId) {
  const { rows } = await query(
    'SELECT * FROM budgets WHERE user_id = $1 AND category_id = $2',
    [userId, categoryId]
  );
  return rows[0] || null;
}

async function upsert(userId, { categoryId, monthlyCap, warnThreshold }) {
  const { rows } = await query(
    `INSERT INTO budgets (user_id, category_id, monthly_cap, warn_threshold)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, category_id) DO UPDATE
       SET monthly_cap = EXCLUDED.monthly_cap,
           warn_threshold = EXCLUDED.warn_threshold
     RETURNING *`,
    [userId, categoryId, monthlyCap, warnThreshold]
  );
  return rows[0];
}

module.exports = { listAll, findByCategory, upsert };