/**
 * @file apps/api/src/models/equbPayout.model.js
 *
 * One row per payout week — who received the pot and (optionally) the
 * income transaction that was created for it.
 */

const { query } = require('../db/pool');

async function listByCycle(userId, cycleId) {
  const { rows } = await query(
    `SELECT p.*, m.name AS member_name
       FROM equb_payouts p
       JOIN equb_members m ON m.id = p.member_id
      WHERE p.user_id = $1 AND p.cycle_id = $2
      ORDER BY p.week_no ASC`,
    [userId, cycleId]
  );
  return rows;
}

async function insert(client, { userId, cycleId, weekNo, memberId, amount, transactionId = null, note = '' }) {
  const { rows } = await client.query(
    `INSERT INTO equb_payouts
       (user_id, cycle_id, week_no, member_id, amount, transaction_id, note)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [userId, cycleId, weekNo, memberId, amount, transactionId, note]
  );
  return rows[0];
}

async function findByWeek(userId, cycleId, weekNo) {
  const { rows } = await query(
    'SELECT * FROM equb_payouts WHERE user_id = $1 AND cycle_id = $2 AND week_no = $3',
    [userId, cycleId, weekNo]
  );
  return rows[0] || null;
}

module.exports = { listByCycle, insert, findByWeek };