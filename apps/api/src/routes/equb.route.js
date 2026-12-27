/**
 * /equb router — cycles, group members, per-member payments, and payouts.
 */

const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const {
  validateEqubCycle,
  validateEqubUpdate,
  validateEqubPayment,
  validateEqubMember,
  validateEqubMemberPayment,
  validateEqubPayout,
} = require('../validators/equb.validator');
const controller = require('../controllers/equb.controller');

const router = express.Router();

router.use(requireAuth);

/* Cycles */
router.get('/', asyncHandler(controller.list));
router.post('/', validate(validateEqubCycle), asyncHandler(controller.create));
router.patch('/:id', validate(validateEqubUpdate), asyncHandler(controller.update));
router.delete('/:id', asyncHandler(controller.remove));

/* Solo cycle payments (existing flow) */
router.get('/:id/payments', asyncHandler(controller.listPayments));
router.post('/:id/payments', validate(validateEqubPayment), asyncHandler(controller.recordPayment));

/* Group members */
router.get('/:id/members', asyncHandler(controller.listMembers));
router.post('/:id/members', validate(validateEqubMember), asyncHandler(controller.addMember));
router.patch('/:id/members/:memberId', validate(validateEqubMember), asyncHandler(controller.updateMember));
router.delete('/:id/members/:memberId', asyncHandler(controller.removeMember));

/* Group member payments */
router.get('/:id/member-payments', asyncHandler(controller.listMemberPayments));
router.post('/:id/member-payments', validate(validateEqubMemberPayment), asyncHandler(controller.recordMemberPayment));
router.delete('/:id/member-payments/:memberId/:weekNo', asyncHandler(controller.removeMemberPayment));

/* Group payouts */
router.get('/:id/payouts', asyncHandler(controller.listPayouts));
router.post('/:id/payouts', validate(validateEqubPayout), asyncHandler(controller.recordPayout));

module.exports = router;