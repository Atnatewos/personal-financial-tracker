/**
 * @file apps/api/src/models/category.model.js
 */

const { query } = require('../db/pool');

async function list(userId, kind) {
  if (kind) {
    const { rows } = await query(
      'SELECT * FROM categories WHERE user_id = $1 AND kind = $2 AND is_archived = FALSE ORDER BY sort_order, id',
      [userId, kind]
    );
    return rows;
  }
  const { rows } = await query(
    'SELECT * FROM categories WHERE user_id = $1 AND is_archived = FALSE ORDER BY kind, sort_order, id',
    [userId]
  );
  return rows;
}

async function findById(userId, id) {
  const { rows } = await query('SELECT * FROM categories WHERE user_id = $1 AND id = $2', [userId, id]);
  return rows[0] || null;
}

module.exports = { list, findById };