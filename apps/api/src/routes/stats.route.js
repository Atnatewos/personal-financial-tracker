/**
 * /stats router.
 */

const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth.middleware');
const controller = require('../controllers/stats.controller');

const router = express.Router();

router.use(requireAuth);
router.get('/monthly', asyncHandler(controller.monthly));

module.exports = router;