/**
 * @file apps/api/src/services/equbMember.service.js
 *
 * Group-mode Equb business logic: members, per-member weekly payments, and
 * payouts. Enforces ownership, cycle mode, and state invariants.
 *
 * Invariants:
 *  - Every mutation verifies the cycle belongs to the caller and is in
 *    `group` mode.
 *  - Member payments are idempotent per (cycle, member, week) via a unique
 *    DB constraint — duplicates surface as 409.
 *  - Payouts verify the recipient's `payout_week` matches the requested
 *    `week_no` so the payout order cannot drift.
 *  - Payouts optionally create an income transaction into
 *    `cycle.payout_wallet_id` when `cycle.payout_creates_income = TRUE`.
 *  - Each payout advances `current_week` and (unless finished) moves
 *    `next_payout_date` forward by 7 days — inside the same DB transaction.
 */

const equbModel = require('../models/equb.model');
const equbMemberModel = require('../models/equbMember.model');
const equbMemberPaymentModel = require('../models/equbMemberPayment.model');
const equbPayoutModel = require('../models/equbPayout.model');
const transactionModel = require('../models/transaction.model');
const walletModel = require('../models/wallet.model');
const { withTransaction, query } = require('../db/pool');
const { httpError } = require('../utils/response');
const { ERROR_CODES, TRANSACTION_TYPES } = require('../config/constants');
const { appConfig } = require('@babi/shared/config');

/**
 * Fetch the cycle and confirm it belongs to the user and is in group mode.
 * @param {number} userId
 * @param {number} cycleId
 */
async function assertGroupCycle(userId, cycleId) {
  const cycle = await equbModel.findById(userId, cycleId);
  if (!cycle) throw httpError('Equb cycle not found', ERROR_CODES.NOT_FOUND, 404);
  if (cycle.mode !== 'group') {
    throw httpError('This cycle is not in group mode', ERROR_CODES.VALIDATION_ERROR, 400);
  }
  return cycle;
}

/* -------------------------------------------------------------------------- */
/* Members                                                                    */
/* -------------------------------------------------------------------------- */

async function listMembers(userId, cycleId) {
  await assertGroupCycle(userId, cycleId);
  return equbMemberModel.listByCycle(userId, cycleId);
}

async function addMember(userId, cycleId, input) {
  await assertGroupCycle(userId, cycleId);

  const { rows } = await query(
    'SELECT COUNT(*)::int AS n FROM equb_members WHERE user_id = $1 AND cycle_id = $2',
    [userId, cycleId]
  );
  if (rows[0].n >= appConfig.limits.equbMaxMembers) {
    throw httpError(
      `Maximum ${appConfig.limits.equbMaxMembers} members reached`,
      ERROR_CODES.CONFLICT,
      409
    );
  }

  try {
    return await equbMemberModel.create(userId, {
      cycleId,
      name: input.name,
      phone: input.phone || '',
      payoutWeek: input.payoutWeek,
    });
  } catch (err) {
    if (err.code === '23505') {
      throw httpError(
        `A member is already scheduled for week ${input.payoutWeek}`,
        ERROR_CODES.CONFLICT,
        409
      );
    }
    throw err;
  }
}

async function updateMember(userId, memberId, patch) {
  const existing = await equbMemberModel.findById(userId, memberId);
  if (!existing) throw httpError('Member not found', ERROR_CODES.NOT_FOUND, 404);

  try {
    return await equbMemberModel.updateById(userId, memberId, patch);
  } catch (err) {
    if (err.code === '23505') {
      throw httpError(
        'Another member is already scheduled for that payout week',
        ERROR_CODES.CONFLICT,
        409
      );
    }
    throw err;
  }
}

async function removeMember(userId, memberId) {
  const existing = await equbMemberModel.findById(userId, memberId);
  if (!existing) throw httpError('Member not found', ERROR_CODES.NOT_FOUND, 404);

  // Refuse to delete a member who has already received a payout — that row
  // is referenced by equb_payouts and carries historical meaning.
  const { rows } = await query(
    'SELECT COUNT(*)::int AS n FROM equb_payouts WHERE user_id = $1 AND member_id = $2',
    [userId, memberId]
  );
  if (rows[0].n > 0) {
    throw httpError(
      'Cannot delete a member who has already received a payout',
      ERROR_CODES.CONFLICT,
      409
    );
  }

  await equbMemberModel.remove(userId, memberId);
  return { id: memberId };
}

/* -------------------------------------------------------------------------- */
/* Member payments                                                            */
/* -------------------------------------------------------------------------- */

async function listMemberPayments(userId, cycleId) {
  await assertGroupCycle(userId, cycleId);
  return equbMemberPaymentModel.listByCycle(userId, cycleId);
}

async function recordMemberPayment(userId, cycleId, payment) {
  return withTransaction(async (client) => {
    const { rows: cycleRows } = await client.query(
      'SELECT * FROM equb_cycles WHERE id = $1 AND user_id = $2 AND archived_at IS NULL FOR UPDATE',
      [cycleId, userId]
    );
    const cycle = cycleRows[0];
    if (!cycle) throw httpError('Equb cycle not found', ERROR_CODES.NOT_FOUND, 404);
    if (cycle.mode !== 'group') {
      throw httpError(
        'Member payments are only valid for group cycles',
        ERROR_CODES.VALIDATION_ERROR,
        400
      );
    }
    if (!cycle.is_active) {
      throw httpError('This cycle is no longer active', ERROR_CODES.CONFLICT, 409);
    }

    const { rows: memberRows } = await client.query(
      'SELECT * FROM equb_members WHERE id = $1 AND cycle_id = $2 AND user_id = $3',
      [payment.memberId, cycleId, userId]
    );
    if (!memberRows[0]) throw httpError('Member not found', ERROR_CODES.NOT_FOUND, 404);

    if (payment.weekNo > Number(cycle.total_weeks)) {
      throw httpError('Week is out of range for this cycle', ERROR_CODES.VALIDATION_ERROR, 400);
    }

    try {
      return await equbMemberPaymentModel.insert(client, {
        userId,
        cycleId,
        memberId: payment.memberId,
        weekNo: payment.weekNo,
        amount: payment.amount,
        note: payment.note || '',
      });
    } catch (err) {
      if (err.code === '23505') {
        throw httpError(
          'This member has already paid for this week',
          ERROR_CODES.CONFLICT,
          409
        );
      }
      throw err;
    }
  });
}

async function removeMemberPayment(userId, cycleId, memberId, weekNo) {
  await assertGroupCycle(userId, cycleId);
  const deleted = await equbMemberPaymentModel.removeByKey(userId, cycleId, memberId, weekNo);
  if (!deleted) throw httpError('Payment not found', ERROR_CODES.NOT_FOUND, 404);
  return { ok: true };
}

/* -------------------------------------------------------------------------- */
/* Payouts                                                                    */
/* -------------------------------------------------------------------------- */

async function listPayouts(userId, cycleId) {
  await assertGroupCycle(userId, cycleId);
  return equbPayoutModel.listByCycle(userId, cycleId);
}

async function recordPayout(userId, cycleId, payout) {
  return withTransaction(async (client) => {
    const { rows: cycleRows } = await client.query(
      'SELECT * FROM equb_cycles WHERE id = $1 AND user_id = $2 AND archived_at IS NULL FOR UPDATE',
      [cycleId, userId]
    );
    const cycle = cycleRows[0];
    if (!cycle) throw httpError('Equb cycle not found', ERROR_CODES.NOT_FOUND, 404);
    if (cycle.mode !== 'group') {
      throw httpError('Payouts are only valid for group cycles', ERROR_CODES.VALIDATION_ERROR, 400);
    }

    const { rows: memberRows } = await client.query(
      'SELECT * FROM equb_members WHERE id = $1 AND cycle_id = $2 AND user_id = $3',
      [payout.memberId, cycleId, userId]
    );
    const member = memberRows[0];
    if (!member) throw httpError('Member not found', ERROR_CODES.NOT_FOUND, 404);

    if (Number(member.payout_week) !== Number(payout.weekNo)) {
      throw httpError(
        `Member ${member.name} is scheduled for week ${member.payout_week}, not ${payout.weekNo}`,
        ERROR_CODES.VALIDATION_ERROR,
        400
      );
    }

    const { rows: existingRows } = await client.query(
      'SELECT id FROM equb_payouts WHERE user_id = $1 AND cycle_id = $2 AND week_no = $3',
      [userId, cycleId, payout.weekNo]
    );
    if (existingRows[0]) {
      throw httpError(
        `Payout for week ${payout.weekNo} has already been recorded`,
        ERROR_CODES.CONFLICT,
        409
      );
    }

    let transactionId = null;
    if (cycle.payout_creates_income && cycle.payout_wallet_id) {
      const { rows: catRows } = await client.query(
        "SELECT id FROM categories WHERE user_id = $1 AND kind = 'income' ORDER BY sort_order LIMIT 1",
        [userId]
      );
      const cat = catRows[0];
      if (!cat) {
        throw httpError('No income category found for payout', ERROR_CODES.CONFLICT, 409);
      }
      const tx = await transactionModel.insert(client, {
        userId,
        type: TRANSACTION_TYPES.INCOME,
        amount: payout.amount,
        walletId: cycle.payout_wallet_id,
        toWalletId: null,
        categoryId: cat.id,
        note: `Equb payout — ${cycle.name} week ${payout.weekNo} (${member.name})`,
        occurredAt: null,
      });
      await walletModel.adjustBalance(client, cycle.payout_wallet_id, Number(payout.amount));
      transactionId = tx.id;
    }

    const payoutRow = await equbPayoutModel.insert(client, {
      userId,
      cycleId,
      weekNo: payout.weekNo,
      memberId: payout.memberId,
      amount: payout.amount,
      transactionId,
      note: payout.note || '',
    });

    // Advance week + payout date
    const newWeek = Number(cycle.current_week) + 1;
    if (newWeek <= Number(cycle.total_weeks)) {
      await client.query(
        'UPDATE equb_cycles SET current_week = $1 WHERE id = $2',
        [newWeek, cycleId]
      );
      if (newWeek < Number(cycle.total_weeks)) {
        await client.query(
          `UPDATE equb_cycles
              SET next_payout_date = COALESCE(next_payout_date, CURRENT_DATE) + INTERVAL '7 days'
            WHERE id = $1`,
          [cycleId]
        );
      }
    }

    return payoutRow;
  });
}

module.exports = {
  listMembers,
  addMember,
  updateMember,
  removeMember,
  listMemberPayments,
  recordMemberPayment,
  removeMemberPayment,
  listPayouts,
  recordPayout,
};