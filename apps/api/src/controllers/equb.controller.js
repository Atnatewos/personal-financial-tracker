/**
 * @file apps/api/src/controllers/equb.controller.js
 *
 * Equb endpoints — cycles (both modes), members, member payments, payouts.
 *
 * Delete semantics:
 *  - `DELETE /equb/:id`           → archive (soft-delete; keeps history)
 *  - `DELETE /equb/:id?hard=true` → permanently delete (blocked if payouts exist)
 */

const equbService = require('../services/equb.service');
const equbMemberService = require('../services/equbMember.service');
const { ok } = require('../utils/response');

/* ---------- Cycles ---------- */

async function list(req, res) {
  const mode = req.query.mode;
  ok(res, await equbService.listActiveCycles(req.userId, mode));
}
async function create(req, res) { ok(res, await equbService.createCycle(req.userId, req.body), 201); }
async function update(req, res) { ok(res, await equbService.updateCycle(req.userId, Number(req.params.id), req.body)); }

/**
 * Delete an Equb cycle.
 * Query param `?hard=true` (or `1`) triggers permanent deletion — subject to
 * the rule that cycles with recorded payouts can only be archived.
 */
async function remove(req, res) {
  const id = Number(req.params.id);
  const hard = req.query.hard === 'true' || req.query.hard === '1';
  if (hard) {
    ok(res, await equbMemberService.hardDeleteCycle(req.userId, id));
  } else {
    ok(res, await equbService.archiveCycle(req.userId, id, req.body?.reason || ''));
  }
}

async function listPayments(req, res) { ok(res, await equbService.listPayments(req.userId, Number(req.params.id))); }
async function recordPayment(req, res) { ok(res, await equbService.recordPayment(req.userId, Number(req.params.id), req.body), 201); }

/* ---------- Members ---------- */

async function listMembers(req, res) {
  ok(res, await equbMemberService.listMembers(req.userId, Number(req.params.id)));
}
async function addMember(req, res) {
  ok(res, await equbMemberService.addMember(req.userId, Number(req.params.id), req.body), 201);
}
async function updateMember(req, res) {
  ok(res, await equbMemberService.updateMember(req.userId, Number(req.params.memberId), req.body));
}
async function removeMember(req, res) {
  ok(res, await equbMemberService.removeMember(req.userId, Number(req.params.memberId)));
}

/* ---------- Member Payments ---------- */

async function listMemberPayments(req, res) {
  ok(res, await equbMemberService.listMemberPayments(req.userId, Number(req.params.id)));
}
async function recordMemberPayment(req, res) {
  ok(res, await equbMemberService.recordMemberPayment(req.userId, Number(req.params.id), req.body), 201);
}
async function removeMemberPayment(req, res) {
  ok(res, await equbMemberService.removeMemberPayment(
    req.userId,
    Number(req.params.id),
    Number(req.params.memberId),
    Number(req.params.weekNo)
  ));
}

/* ---------- Payouts ---------- */

async function listPayouts(req, res) {
  ok(res, await equbMemberService.listPayouts(req.userId, Number(req.params.id)));
}
async function recordPayout(req, res) {
  ok(res, await equbMemberService.recordPayout(req.userId, Number(req.params.id), req.body), 201);
}

module.exports = {
  list, create, update, remove, listPayments, recordPayment,
  listMembers, addMember, updateMember, removeMember,
  listMemberPayments, recordMemberPayment, removeMemberPayment,
  listPayouts, recordPayout,
};