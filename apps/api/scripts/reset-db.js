#!/usr/bin/env node
/**
 * @file apps/api/scripts/reset-db.js
 *
 * Nuke-and-rebuild the database:
 *   1. Drop the `public` schema (all tables, indexes, constraints, functions)
 *   2. Recreate the schema
 *   3. Replay every numbered migration `001 → NNN` in order
 *   4. Register a known account (babi@example.com / babi1234)
 *   5. Seed default wallets, categories, budgets, Equb cycle for that account
 *   6. Sync the `_migrations` bookkeeping table
 *
 * Run from the repo root:
 *   node apps/api/scripts/reset-db.js
 *
 * WARNING: This drops ALL data in the connected database. Dev-only tool.
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../../.env') });

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const MIGRATIONS_DIR = path.resolve(__dirname, '../src/db/migrations');

// The known account we create after reset. Change these if you want.
const KNOWN_ACCOUNT = {
  name: 'Babi',
  email: 'babi@example.com',
  password: 'babi1234',
};

async function main() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
  });

  try {
    // ── 1. Drop + recreate schema ────────────────────────────────────────
    console.log('🗑️  Dropping public schema...');
    await pool.query('DROP SCHEMA public CASCADE');
    await pool.query('CREATE SCHEMA public');
    console.log('✅ Schema nuked');

    // ── 2. Replay migrations ─────────────────────────────────────────────
    const files = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((f) => /^\d{3}_.+\.sql$/.test(f))
      .sort();
    console.log(`📂 Applying ${files.length} migrations...`);

    for (const file of files) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      await pool.query('BEGIN');
      try {
        await pool.query(sql);
        await pool.query('COMMIT');
        console.log(`   ✅ ${file}`);
      } catch (err) {
        await pool.query('ROLLBACK');
        throw new Error(`Migration ${file} failed: ${err.message}`);
      }
    }

    // ── 3. Create _migrations tracking table with checksums ──────────────
    await pool.query(`
      CREATE TABLE IF NOT EXISTS _migrations (
        filename    TEXT PRIMARY KEY,
        checksum    TEXT NOT NULL,
        applied_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    for (const file of files) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      const sum = crypto.createHash('sha256').update(sql).digest('hex');
      await pool.query(
        'INSERT INTO _migrations (filename, checksum) VALUES ($1, $2) ON CONFLICT (filename) DO NOTHING',
        [file, sum]
      );
    }
    console.log('✅ _migrations tracking synced');

    // ── 4. Create known account ──────────────────────────────────────────
    console.log('👤 Creating known account...');
    const rounds = Number(process.env.PIN_HASH_ROUNDS || 10);
    const passwordHash = await bcrypt.hash(KNOWN_ACCOUNT.password, rounds);

    const userResult = await pool.query(
      `INSERT INTO users (name, email, password_hash, language, theme)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, language, theme`,
      [KNOWN_ACCOUNT.name, KNOWN_ACCOUNT.email, passwordHash, 'en', 'dark']
    );
    const user = userResult.rows[0];
    console.log(`   ✅ user created: id=${user.id} name=${user.name} email=${user.email}`);

    // ── 5. Seed default wallets ──────────────────────────────────────────
    const walletDefs = [
      ['Cash', '#10B981', 'banknote', 1],
      ['Telebirr', '#0088FF', 'smartphone', 2],
      ['CBE Bank', '#F25C05', 'landmark', 3],
    ];
    for (const [name, color, icon, sort] of walletDefs) {
      await pool.query(
        `INSERT INTO wallets (user_id, name, color, icon, initial_balance, balance, sort_order)
         VALUES ($1, $2, $3, $4, 0, 0, $5)`,
        [user.id, name, color, icon, sort]
      );
    }
    console.log('   ✅ 3 wallets seeded');

    // ── 6. Seed categories + budgets ─────────────────────────────────────
    // [key, kind, label, icon, color, sort, budget]
    const categoryDefs = [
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
    for (const [key, kind, label, icon, color, sort, budget] of categoryDefs) {
      const r = await pool.query(
        `INSERT INTO categories (user_id, key, kind, label, icon, color, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [user.id, key, kind, label, icon, color, sort]
      );
      if (budget) {
        await pool.query(
          `INSERT INTO budgets (user_id, category_id, monthly_cap, warn_threshold)
           VALUES ($1, $2, $3, 0.90)`,
          [user.id, r.rows[0].id, budget]
        );
      }
    }
    console.log('   ✅ 12 categories + 8 budgets seeded');

    // ── 7. Seed default Equb cycle ───────────────────────────────────────
    const { rows: cashRows } = await pool.query(
      'SELECT id FROM wallets WHERE user_id = $1 AND name = $2 LIMIT 1',
      [user.id, 'Cash']
    );
    if (cashRows[0]) {
      await pool.query(
        `INSERT INTO equb_cycles (user_id, name, weekly_amount, total_weeks, current_week, wallet_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [user.id, 'Weekly Equb', 1000, 20, 0, cashRows[0].id]
      );
    }
    console.log('   ✅ default Equb cycle seeded');

    // ── 8. Summary ───────────────────────────────────────────────────────
    console.log('');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('✅ DONE — Fresh DB with known account');
    console.log('═══════════════════════════════════════════════════════════');
    console.log(`  Email:    ${KNOWN_ACCOUNT.email}`);
    console.log(`  Password: ${KNOWN_ACCOUNT.password}`);
    console.log(`  Name:     ${KNOWN_ACCOUNT.name}`);
    console.log('═══════════════════════════════════════════════════════════');
  } catch (err) {
    console.error('❌ FAILED:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
