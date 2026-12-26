/**
 * /budgets router.
 */

const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { validateBudgetUpsert } = require('../validators/budget.validator');
const controller = require('../controllers/budgets.controller');

const router = express.Router();

router.use(requireAuth);
router.get('/', asyncHandler(controller.list));
router.put('/', validate(validateBudgetUpsert), asyncHandler(controller.upsert));

module.exports = router;