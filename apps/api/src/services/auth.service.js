/**
 * @file apps/api/src/services/auth.service.js
 *
 * Multi-user auth: register, login, logout, change PIN, preferences.
 *
 * Password hashing uses bcrypt (same as PIN). PIN is optional — it's an
 * app-lock that can be set in Settings after login.
 */

const bcrypt = require('bcryptjs');
const userModel = require('../models/user.model');
const { signSession } = require('../utils/jwt');
const { httpError } = require('../utils/response');
const { ERROR_CODES } = require('../config/constants');
const env = require('../config/env');

async function hashSecret(value) {
  return bcrypt.hash(value, env.auth.pinHashRounds);
}

async function verifySecret(value, hash) {
  if (!hash) return false;
  return bcrypt.compare(value, hash);
}

/**
 * Seed default wallets, categories, budgets, and an Equb cycle for a new user.
 * Idempotent — safe to re-run.
 * @param {number} userId
 */
async function seedUserDefaults(userId) {
  const { query } = require('../db/pool');

  const walletDefs = [
    { name: 'Cash', color: '#10B981', icon: 'banknote', sort: 1 },
    { name: 'Telebirr', color: '#0088FF', icon: 'smartphone', sort: 2 },
    { name: 'CBE Bank', color: '#F25C05', icon: 'landmark', sort: 3 },
  ];
  for (const w of walletDefs) {
    await query(
      `INSERT INTO wallets (user_id, name, color, icon, initial_balance, balance, sort_order)
       VALUES ($1, $2, $3, $4, 0, 0, $5)
       ON CONFLICT (user_id, name) DO NOTHING`,
      [userId, w.name, w.color, w.icon, w.sort]
    );
  }

  const categories = [
    ['food', 'expense', 'Food & Coffee', 'utensils', '#F25C05', 1, 6000],
    ['transport', 'expense', 'Transport', 'car', '#0088FF', 2, 4000],
    ['rent', 'expense', 'Rent & Bills', 'home', '#8B5CF6', 3, 12000],
    ['phone', 'expense', 'Phone & Data', 'wifi', '#06B6D4', 4, 1500],
    ['family', 'expense', 'Family', 'users', '#EC4899', 5, 5000],
    ['health', 'expense', 'Health', 'heart-pulse', '#EF4444', 6, 2000],
    ['shopping', 'expense', 'Shopping', 'shopping-bag', '#EAB308', 7, 3500],
    ['other', 'expense', 'Other', 'more-horizontal', '#94A3B8', 8, 2000],
    ['salary', 'income', 'Salary', 'briefcase', '#10B981', 1, null],
    ['side_income', 'income', 'Side Income', 'trending-up', '#0088FF', 2, null],
    ['gift', 'income', 'Gift / Bonus', 'gift', '#F25C05', 3, null],
    ['other_income', 'income', 'Other', 'plus-circle', '#94A3B8', 4, null],
  ];
  for (const [key, kind, label, icon, color, sort, budget] of categories) {
    await query(
      `INSERT INTO categories (user_id, key, kind, label, icon, color, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (user_id, key) DO NOTHING`,
      [userId, key, kind, label, icon, color, sort]
    );
    if (budget) {
      await query(
        `INSERT INTO budgets (user_id, category_id, monthly_cap, warn_threshold)
         SELECT $1, c.id, $2, 0.90 FROM categories c
         WHERE c.user_id = $1 AND c.key = $3
         ON CONFLICT (user_id, category_id) DO NOTHING`,
        [userId, budget, key]
      );
    }
  }

  const { rows } = await query(
    'SELECT id FROM equb_cycles WHERE user_id = $1 AND is_active = TRUE LIMIT 1',
    [userId]
  );
  if (rows.length === 0) {
    const { rows: wallets } = await query(
      'SELECT id FROM wallets WHERE user_id = $1 AND name = $2 LIMIT 1',
      [userId, 'Cash']
    );
    if (wallets[0]) {
      await query(
        `INSERT INTO equb_cycles (user_id, name, weekly_amount, total_weeks, current_week, wallet_id)
         VALUES ($1, 'Weekly Equb', 1000, 20, 0, $2)`,
        [userId, wallets[0].id]
      );
    }
  }
}

/**
 * Register a new user. Seeds default wallets/categories/budgets/equb.
 * @param {{ name: string, email?: string, phone?: string, password: string }} input
 */
async function register(input) {
  const { name, email, phone, password } = input;

  const existing = await userModel.findByIdentifier({ email, phone });
  if (existing) {
    throw httpError('An account with that email or phone already exists', ERROR_CODES.CONFLICT, 409);
  }

  const passwordHash = await hashSecret(password);
  const row = await userModel.create({ name, email, phone, passwordHash });
  await seedUserDefaults(row.id);
  const token = await signSession({ sub: row.id });

  return { token, user: userModel.toPublic(row) };
}

/**
 * Log in with email or phone + password.
 * @param {{ email?: string, phone?: string, password: string }} input
 */
async function login(input) {
  const { email, phone, password } = input;
  const user = await userModel.findByIdentifier({ email, phone });
  if (!user) throw httpError('Invalid credentials', ERROR_CODES.UNAUTHORIZED, 401);

  const ok = await verifySecret(password, user.password_hash);
  if (!ok) throw httpError('Invalid credentials', ERROR_CODES.UNAUTHORIZED, 401);

  const token = await signSession({ sub: user.id });
  return { token, user: userModel.toPublic(user) };
}

async function getSessionUser(userId) {
  const user = await userModel.findById(userId);
  if (!user) throw httpError('User not found', ERROR_CODES.UNAUTHORIZED, 401);
  return userModel.toPublic(user);
}

async function changePassword(userId, currentPassword, newPassword) {
  const user = await userModel.findById(userId);
  if (!user) throw httpError('User not found', ERROR_CODES.UNAUTHORIZED, 401);

  const ok = await verifySecret(currentPassword, user.password_hash);
  if (!ok) throw httpError('Current password is incorrect', ERROR_CODES.UNAUTHORIZED, 401);

  await userModel.updatePasswordHash(userId, await hashSecret(newPassword));
}

async function setPin(userId, currentPassword, pin) {
  const user = await userModel.findById(userId);
  if (!user) throw httpError('User not found', ERROR_CODES.UNAUTHORIZED, 401);

  const ok = await verifySecret(currentPassword, user.password_hash);
  if (!ok) throw httpError('Current password is incorrect', ERROR_CODES.UNAUTHORIZED, 401);

  await userModel.updatePinHash(userId, await hashSecret(pin));
}

async function verifyPin(userId, pin) {
  const user = await userModel.findById(userId);
  if (!user) throw httpError('User not found', ERROR_CODES.UNAUTHORIZED, 401);
  if (!user.pin_hash) throw httpError('No PIN set for this account', ERROR_CODES.CONFLICT, 409);

  const ok = await verifySecret(pin, user.pin_hash);
  if (!ok) throw httpError('Incorrect PIN', ERROR_CODES.UNAUTHORIZED, 401);
}

async function updatePreferences(userId, patch) {
  if (patch.language && !['en', 'am'].includes(patch.language)) {
    throw httpError('Unsupported language', ERROR_CODES.VALIDATION_ERROR, 400);
  }
  if (patch.theme && !['dark', 'light'].includes(patch.theme)) {
    throw httpError('Unsupported theme', ERROR_CODES.VALIDATION_ERROR, 400);
  }
  await userModel.updatePreferences(userId, patch);
  return getSessionUser(userId);
}

module.exports = {
  register,
  login,
  getSessionUser,
  changePassword,
  setPin,
  verifyPin,
  updatePreferences,
  seedUserDefaults,
};