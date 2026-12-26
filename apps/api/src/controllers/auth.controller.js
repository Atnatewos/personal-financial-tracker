/**
 * @file apps/api/src/controllers/auth.controller.js
 *
 * Auth endpoints — register, login, logout, session, change password, PIN.
 */

const authService = require('../services/auth.service');
const { ok } = require('../utils/response');
const { SESSION_COOKIE_NAME } = require('../config/constants');
const env = require('../config/env');

function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    maxAge: env.auth.sessionTtlHours * 3600 * 1000,
    path: '/',
  };
}

async function register(req, res) {
  const { token, user } = await authService.register(req.body);
  res.cookie(SESSION_COOKIE_NAME, token, cookieOptions());
  ok(res, { user }, 201);
}

async function login(req, res) {
  const { token, user } = await authService.login(req.body);
  res.cookie(SESSION_COOKIE_NAME, token, cookieOptions());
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
  register,
  login,
  session,
  logout,
  changePassword,
  setPin,
  verifyPin,
  updatePreferences,
};