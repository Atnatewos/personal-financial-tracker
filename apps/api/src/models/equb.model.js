/**
 * @file apps/api/src/models/equb.model.js
 */

const { query } = require('../db/pool');

async function listActive(userId) {
  const { rows } = await query(
    'SELECT * FROM equb_cycles WHERE user_id = $1 AND is_active = TRUE ORDER BY id DESC',
    [userId]
  );
  return rows;
}

async function findById(userId, id) {
  const { rows } = await query('SELECT * FROM equb_cycles WHERE user_id = $1 AND id = $2', [userId, id]);
  return rows[0] || null;
}

async function create(userId, { name, weeklyAmount, totalWeeks, nextPayoutDate, walletId }) {
  const { rows } = await query(
    `INSERT INTO equb_cycles (user_id, name, weekly_amount, total_weeks, next_payout_date, wallet_id)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [userId, name, weeklyAmount, totalWeeks, nextPayoutDate, walletId]
  );
  return rows[0];
}

async function incrementWeek(client, cycleId) {
  const { rows } = await client.query(
    'UPDATE equb_cycles SET current_week = current_week + 1 WHERE id = $1 RETURNING *',
    [cycleId]
  );
  return rows[0] || null;
}

module.exports = { listActive, findById, create, incrementWeek };