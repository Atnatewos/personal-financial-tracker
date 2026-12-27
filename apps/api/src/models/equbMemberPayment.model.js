/**
 * @file apps/api/src/models/equbMemberPayment.model.js
 *
 * Records one payment per member per week for group Equb cycles.
 * The unique constraint `(cycle_id, member_id, week_no)` makes each
 * (member, week) pair idempotent — a duplicate insert is rejected.
 */

const { query } = require('../db/pool');

async function listByCycle(userId, cycleId) {
  const { rows } = await query(
    `SELECT p.*, m.name AS member_name
       FROM equb_member_payments p
       JOIN equb_members m ON m.id = p.member_id
      WHERE p.user_id = $1 AND p.cycle_id = $2
      ORDER BY p.week_no ASC, p.member_id ASC`,
    [userId, cycleId]
  );
  return rows;
}

async function insert(client, { userId, cycleId, memberId, weekNo, amount, note = '' }) {
  const { rows } = await client.query(
    `INSERT INTO equb_member_payments (user_id, cycle_id, member_id, week_no, amount, note)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [userId, cycleId, memberId, weekNo, amount, note]
  );
  return rows[0];
}

async function removeByKey(userId, cycleId, memberId, weekNo) {
  const { rows } = await query(
    `DELETE FROM equb_member_payments
      WHERE user_id = $1 AND cycle_id = $2 AND member_id = $3 AND week_no = $4
      RETURNING id`,
    [userId, cycleId, memberId, weekNo]
  );
  return rows[0] || null;
}

module.exports = { listByCycle, insert, removeByKey };