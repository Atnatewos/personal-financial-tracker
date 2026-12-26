/**
 * /debts router.
 */

const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { validateCreateDebt, validateDebtPayment } = require('../validators/debt.validator');
const controller = require('../controllers/debts.controller');

const router = express.Router();

router.use(requireAuth);
router.get('/', asyncHandler(controller.list));
router.post('/', validate(validateCreateDebt), asyncHandler(controller.create));
router.post(
  '/:id/payments',
  validate(validateDebtPayment),
  asyncHandler(controller.recordPayment)
);
router.post('/:id/mark-paid', asyncHandler(controller.markPaid));

module.exports = router;