/**
 * Seed runner.
 *
 * Applies db/seed.sql (wallets, categories, budgets, default Equb cycle)
 * and ensures the singleton `users` row exists with a PIN hash.
 */

const bcrypt = require('bcryptjs');
const fs = require('node:fs');
const path = require('node:path');

const env = require('../config/env');
const { pool } = require('./pool');

// seed.sql lives in db/ (not db/migrations/) — schema and data are separate.
const SEED_SQL_PATH = path.join(__dirname, 'seed.sql');

/**
 * Hash the configured default PIN.
 * @returns {Promise<string>}
 */
async function hashDefaultPin() {
  const defaultPin = env.seed.defaultPin;
  if (!process.env.APP_DEFAULT_PIN) {
    // eslint-disable-next-line no-console
    console.warn(
      '[seed] APP_DEFAULT_PIN not set — using "0000". Set it in .env and change the PIN in Settings.'
    );
  }
  return bcrypt.hash(defaultPin, env.auth.pinHashRounds);
}

/**
 * Ensure exactly one `users` row exists.
 */
async function seedUser() {
  const { rows } = await pool.query('SELECT id FROM users WHERE id = 1');
  if (rows.length === 0) {
    const pinHash = await hashDefaultPin();
    await pool.query(
      'INSERT INTO users (id, pin_hash, language, theme) VALUES (1, $1, $2, $3)',
      [pinHash, 'en', 'dark']
    );
    // eslint-disable-next-line no-console
    console.log('[seed] created singleton user with default PIN (change in Settings).');
  } else {
    // eslint-disable-next-line no-console
    console.log('[seed] user already exists — skipping.');
  }
}

/**
 * Run the full seed. Idempotent.
 */
async function runSeed() {
  const sql = fs.readFileSync(SEED_SQL_PATH, 'utf8');
  await pool.query(sql);
  await seedUser();
  // eslint-disable-next-line no-console
  console.log('[seed] complete.');
}

module.exports = { runSeed };