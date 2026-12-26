/**
 * @file apps/api/src/models/equbPayment.model.js
 */

const { query } = require('../db/pool');

async function listByCycle(userId, cycleId) {
  const { rows } = await query(
    'SELECT * FROM equb_payments WHERE user_id = $1 AND cycle_id = $2 ORDER BY week_no',
    [userId, cycleId]
  );
  return rows;
}

async function insert(client, { userId, cycleId, weekNo, amount, walletId, transactionId }) {
  const { rows } = await client.query(
    `INSERT INTO equb_payments (user_id, cycle_id, week_no, amount, wallet_id, transaction_id)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [userId, cycleId, weekNo, amount, walletId, transactionId]
  );
  return rows[0];
}

module.exports = { listByCycle, insert };