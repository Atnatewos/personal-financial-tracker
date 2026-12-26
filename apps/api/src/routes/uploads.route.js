/**
 * /uploads router — Cloudinary signed upload (feature-flagged).
 */

const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth.middleware');
const controller = require('../controllers/uploads.controller');

const router = express.Router();

router.use(requireAuth);
router.post('/sign', asyncHandler(controller.sign));

module.exports = router;