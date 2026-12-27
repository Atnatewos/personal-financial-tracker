/**
 * @file apps/api/src/routes/auth.route.js
 *
 * Auth routes:
 *   Public:    POST /register, POST /login, POST /logout
 *   Protected: GET /session, POST /change-password, POST /pin, POST /verify-pin, PATCH /preferences
 */

const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate.middleware');
const { requireAuth } = require('../middleware/auth.middleware');
const {
  validateRegister,
  validateLogin,
  validateChangePassword,
  validateSetPin,
  validateVerifyPin,
} = require('../validators/auth.validator');
const controller = require('../controllers/auth.controller');

const router = express.Router();

// Every auth route refuses to run when required env vars are missing,
// returning 503 with the exact list instead of an opaque 500.
router.use(controller.requireEnvReady);

router.post('/register', validate(validateRegister), asyncHandler(controller.register));
router.post('/login', validate(validateLogin), asyncHandler(controller.login));
router.post('/logout', asyncHandler(controller.logout));

router.get('/session', requireAuth, asyncHandler(controller.session));
router.post(
  '/change-password',
  requireAuth,
  validate(validateChangePassword),
  asyncHandler(controller.changePassword)
);
router.post('/pin', requireAuth, validate(validateSetPin), asyncHandler(controller.setPin));
router.post(
  '/verify-pin',
  requireAuth,
  validate(validateVerifyPin),
  asyncHandler(controller.verifyPin)
);
router.patch('/preferences', requireAuth, asyncHandler(controller.updatePreferences));

module.exports = router;