/**
 * @file apps/api/src/routes/index.js
 *
 * Route aggregator — mounts every feature router under /api/v1.
 * Public: GET /health, POST /auth/register, POST /auth/login, POST /auth/logout
 * Authenticated: everything else.
 */

const express = require('express');
const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const healthRoute = require('./health.route');
const authRoute = require('./auth.route');
const walletsRoute = require('./wallets.route');
const categoriesRoute = require('./categories.route');
const transactionsRoute = require('./transactions.route');
const debtsRoute = require('./debts.route');
const equbRoute = require('./equb.route');
const budgetsRoute = require('./budgets.route');
const recurringBillsRoute = require('./recurringBills.route');
const statsRoute = require('./stats.route');
const exportRoute = require('./export.route');
const uploadsRoute = require('./uploads.route');

const router = express.Router();

// Stricter rate limit on auth endpoints
const authLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.authMax,
  standardHeaders: true,
  legacyHeaders: false,
});

router.use('/health', healthRoute);
router.use('/auth', authLimiter, authRoute);
router.use('/wallets', walletsRoute);
router.use('/categories', categoriesRoute);
router.use('/transactions', transactionsRoute);
router.use('/debts', debtsRoute);
router.use('/equb', equbRoute);
router.use('/budgets', budgetsRoute);
router.use('/recurring-bills', recurringBillsRoute);
router.use('/stats', statsRoute);
router.use('/export', exportRoute);
router.use('/uploads', uploadsRoute);

module.exports = router;