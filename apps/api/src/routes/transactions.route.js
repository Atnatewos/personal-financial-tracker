/**
 * @file apps/api/src/routes/transactions.route.js
 *
 * /transactions router.
 */

const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const {
  validateCreateTransaction,
  validateUpdateTransaction,
} = require('../validators/transaction.validator');
const controller = require('../controllers/transactions.controller');

const router = express.Router();

router.use(requireAuth);
router.get('/', asyncHandler(controller.list));
router.post('/', validate(validateCreateTransaction), asyncHandler(controller.create));
router.patch('/:id', validate(validateUpdateTransaction), asyncHandler(controller.update));
router.delete('/:id', asyncHandler(controller.remove));

module.exports = router;