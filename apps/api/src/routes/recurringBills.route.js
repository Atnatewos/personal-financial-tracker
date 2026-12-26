/**
 * @file apps/api/src/routes/recurringBills.route.js
 *
 * Recurring bills routes — all authenticated.
 *   GET    /recurring-bills             list active
 *   GET    /recurring-bills?days=7      due within N days
 *   POST   /recurring-bills             create
 *   PATCH  /recurring-bills/:id         update
 *   DELETE /recurring-bills/:id         delete
 */

const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const {
  validateCreateBill,
  validateUpdateBill,
} = require('../validators/recurringBill.validator');
const controller = require('../controllers/recurringBills.controller');

const router = express.Router();

router.use(requireAuth);
router.get('/', asyncHandler(controller.list));
router.post('/', validate(validateCreateBill), asyncHandler(controller.create));
router.patch('/:id', validate(validateUpdateBill), asyncHandler(controller.update));
router.delete('/:id', asyncHandler(controller.remove));

module.exports = router;