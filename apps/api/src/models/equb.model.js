/**
 * @file apps/api/src/models/equb.model.js
 *
 * Equb cycle data access. Supports solo and group modes via the `mode` column.
 * Group cycles additionally have members, member-payments, and payouts — those
 * live in `equbMember.model.js` and `equbPayout.model.js`.
 */

const { query } = require('../db/pool');

async function listActive(userId, mode) {
  const params = [userId];
  let modeFilter = '';
  if (mode === 'solo' || mode === 'group') {
    modeFilter = ' AND c.mode = $2';
    params.push(mode);
  }
  const { rows } = await query(
    `SELECT c.*,
            (SELECT COUNT(*)::int FROM equb_payments p WHERE p.cycle_id = c.id) AS payment_count,
            (SELECT COALESCE(SUM(p.amount), 0) FROM equb_payments p WHERE p.cycle_id = c.id) AS total_paid,
            (SELECT COUNT(*)::int FROM equb_members m WHERE m.cycle_id = c.id) AS member_count
     FROM equb_cycles c
     WHERE c.user_id = $1 AND c.is_active = TRUE AND c.archived_at IS NULL${modeFilter}
     ORDER BY c.id DESC`,
    params
  );
  return rows;
}

async function findById(userId, id) {
  const { rows } = await query(
    'SELECT * FROM equb_cycles WHERE user_id = $1 AND id = $2 AND archived_at IS NULL',
    [userId, id]
  );
  return rows[0] || null;
}

async function create(userId, input) {
  const {
    name, weeklyAmount, totalWeeks, nextPayoutDate, walletId,
    mode = 'solo', adminRole = 'both', payoutCreatesIncome = false,
    payoutWalletId = null, startDate = null,
  } = input;

  const { rows } = await query(
    `INSERT INTO equb_cycles
       (user_id, name, weekly_amount, total_weeks, next_payout_date, wallet_id,
        mode, admin_role, payout_creates_income, payout_wallet_id, start_date)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING *`,
    [userId, name, weeklyAmount, totalWeeks, nextPayoutDate, walletId,
     mode, adminRole, payoutCreatesIncome, payoutWalletId, startDate]
  );
  return rows[0];
}

async function updateById(userId, id, patch) {
  const fields = [];
  const params = [];
  let idx = 1;
  const cols = [
    ['name', 'name'],
    ['weeklyAmount', 'weekly_amount'],
    ['totalWeeks', 'total_weeks'],
    ['nextPayoutDate', 'next_payout_date'],
    ['walletId', 'wallet_id'],
    ['isActive', 'is_active'],
    ['adminRole', 'admin_role'],
    ['payoutCreatesIncome', 'payout_creates_income'],
    ['payoutWalletId', 'payout_wallet_id'],
    ['startDate', 'start_date'],
  ];
  for (const [key, col] of cols) {
    if (patch[key] !== undefined) {
      fields.push(`${col} = $${idx++}`);
      params.push(patch[key]);
    }
  }
  if (fields.length === 0) return findById(userId, id);

  params.push(userId, id);
  const { rows } = await query(
    `UPDATE equb_cycles SET ${fields.join(', ')}
      WHERE user_id = $${idx} AND id = $${idx + 1} AND archived_at IS NULL
      RETURNING *`,
    params
  );
  return rows[0] || null;
}

async function archive(userId, id, reason = '') {
  const { rows } = await query(
    `UPDATE equb_cycles
        SET is_active = FALSE, archived_at = NOW(), archived_reason = $3
      WHERE user_id = $1 AND id = $2 AND archived_at IS NULL
      RETURNING *`,
    [userId, id, reason]
  );
  return rows[0] || null;
}

async function incrementWeek(client, cycleId) {
  const { rows } = await client.query(
    'UPDATE equb_cycles SET current_week = current_week + 1 WHERE id = $1 RETURNING *',
    [cycleId]
  );
  return rows[0] || null;
}

async function advanceNextPayout(client, cycleId) {
  const { rows } = await client.query(
    `UPDATE equb_cycles
        SET next_payout_date = COALESCE(next_payout_date, CURRENT_DATE) + INTERVAL '7 days'
      WHERE id = $1
      RETURNING *`,
    [cycleId]
  );
  return rows[0] || null;
}

module.exports = {
  listActive, findById, create, updateById, archive,
  incrementWeek, advanceNextPayout,
};