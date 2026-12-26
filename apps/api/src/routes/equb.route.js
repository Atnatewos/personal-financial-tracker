/**
 * /equb router.
 */

const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { validateEqubCycle, validateEqubPayment } = require('../validators/equb.validator');
const controller = require('../controllers/equb.controller');

const router = express.Router();

router.use(requireAuth);
router.get('/', asyncHandler(controller.list));
router.post('/', validate(validateEqubCycle), asyncHandler(controller.create));
router.post(
  '/:id/payments',
  validate(validateEqubPayment),
  asyncHandler(controller.recordPayment)
);

module.exports = router;