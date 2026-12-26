#!/usr/bin/env node
/**
 * Migration CLI entry.
 *
 * Usage:
 *   npm run migrate              # apply pending migrations
 *   npm run migrate -- --reset   # truncate _migrations and re-apply all
 *
 * Loads the monorepo-root `.env` before any config module reads
 * `process.env`, then delegates to the migration runner.
 */

const path = require('node:path');

// Load the monorepo-root .env before requiring any config module.
// __dirname = apps/api/scripts → ../../../ = repo root (babi-financials/)
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const { runMigrations } = require('../src/db/migrate');

const reset = process.argv.includes('--reset');

runMigrations({ reset })
  .then(({ applied, skipped }) => {
    // eslint-disable-next-line no-console
    console.log(`✅ migrations done — applied ${applied.length}, skipped ${skipped.length}`);
    process.exit(0);
  })
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error('❌ migration failed:', error.message);
    process.exit(1);
  });