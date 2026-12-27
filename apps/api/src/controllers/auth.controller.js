/**
 * @file apps/api/src/controllers/auth.controller.js
 *
 * Auth endpoints — register, login, logout, session, change password, PIN.
 *
 * Cookie options are intentionally domain-less so the browser binds the
 * session cookie to whatever host serves the response (`babifinance.vercel.app`,
 * preview URLs, custom domains, localhost). `Secure` is derived from the
 * request protocol so local HTTP dev keeps working while production stays
 * HTTPS-only.
 */

const authService = require('../services/auth.service');
const { ok } = require('../utils/response');
const { SESSION_COOKIE_NAME } = require('../config/constants');
const env = require('../config/env');

/**
 * Guard: if required env vars are missing, return 503 with the exact list.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function requireEnvReady(req, res, next) {
  if (env.validation.ok) return next();
  return res.status(503).json({
    error: 'Server is missing required configuration',
    code: 'CONFIG_INCOMPLETE',
    missing: env.validation.missing,
  });
}

/**
 * Build cookie options for the current request.
 * @param {import('express').Request} req
 */
function cookieOptions(req) {
  const proto = (req.headers['x-forwarded-proto'] || req.protocol || '')
    .toString()
    .split(',')[0]
    .trim()
    .toLowerCase();
  const isHttps = proto === 'https';

  return {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax',
    path: '/',
  };
}

async function register(req, res) {
  const { token, user } = await authService.register(req.body);
  res.cookie(SESSION_COOKIE_NAME, token, cookieOptions(req));
  ok(res, { user }, 201);
}

async function login(req, res) {
  const { token, user } = await authService.login(req.body);
  res.cookie(SESSION_COOKIE_NAME, token, cookieOptions(req));
  ok(res, { user });
}

async function session(req, res) {
  const user = await authService.getSessionUser(req.userId);
  ok(res, { user });
}

async function logout(_req, res) {
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  ok(res, { ok: true });
}

async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  await authService.changePassword(req.userId, currentPassword, newPassword);
  ok(res, { ok: true });
}

async function setPin(req, res) {
  const { currentPassword, pin } = req.body;
  await authService.setPin(req.userId, currentPassword, pin);
  ok(res, { ok: true });
}

async function verifyPin(req, res) {
  const { pin } = req.body;
  await authService.verifyPin(req.userId, pin);
  ok(res, { ok: true });
}

async function updatePreferences(req, res) {
  const user = await authService.updatePreferences(req.userId, req.body || {});
  ok(res, { user });
}

module.exports = {
  requireEnvReady,
  register,
  login,
  session,
  logout,
  changePassword,
  setPin,
  verifyPin,
  updatePreferences,
};