/**
 * /transactions router.
 */

const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { validateCreateTransaction } = require('../validators/transaction.validator');
const controller = require('../controllers/transactions.controller');

const router = express.Router();

router.use(requireAuth);
router.get('/', asyncHandler(controller.list));
router.post('/', validate(validateCreateTransaction), asyncHandler(controller.create));
router.delete('/:id', asyncHandler(controller.remove));

module.exports = router;