/**
 * @file apps/api/src/models/equbMember.model.js
 *
 * Group Equb members — one row per member, one per cycle, sorted by payout
 * week. The unique constraint `(cycle_id, payout_week)` ensures no two
 * members take the pot on the same week.
 */

const { query } = require('../db/pool');

async function listByCycle(userId, cycleId) {
  const { rows } = await query(
    `SELECT * FROM equb_members
      WHERE user_id = $1 AND cycle_id = $2
      ORDER BY payout_week ASC`,
    [userId, cycleId]
  );
  return rows;
}

async function findById(userId, id) {
  const { rows } = await query(
    'SELECT * FROM equb_members WHERE user_id = $1 AND id = $2',
    [userId, id]
  );
  return rows[0] || null;
}

async function create(userId, { cycleId, name, phone = '', payoutWeek }) {
  const { rows } = await query(
    `INSERT INTO equb_members (user_id, cycle_id, name, phone, payout_week)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [userId, cycleId, name, phone, payoutWeek]
  );
  return rows[0];
}

async function updateById(userId, id, patch) {
  const fields = [];
  const params = [];
  let idx = 1;
  for (const [k, col] of [
    ['name', 'name'],
    ['phone', 'phone'],
    ['payoutWeek', 'payout_week'],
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
    `UPDATE equb_members SET ${fields.join(', ')}
      WHERE user_id = $${idx} AND id = $${idx + 1}
      RETURNING *`,
    params
  );
  return rows[0] || null;
}

async function remove(userId, id) {
  const { rows } = await query(
    'DELETE FROM equb_members WHERE user_id = $1 AND id = $2 RETURNING id',
    [userId, id]
  );
  return rows[0] || null;
}

module.exports = { listByCycle, findById, create, updateById, remove };