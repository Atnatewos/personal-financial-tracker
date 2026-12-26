#!/usr/bin/env node
/**
 * Seed CLI entry.
 *
 * Usage: npm run seed
 *
 * Loads the monorepo-root `.env`, runs migrations/seed.sql (wallets, categories,
 * budgets, default Equb cycle) and ensures the singleton `users` row exists.
 */

const path = require('node:path');

// __dirname = apps/api/scripts → ../../../ = repo root (babi-financials/)
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const { runSeed } = require('../src/db/seed');
const { closePool } = require('../src/db/pool');

runSeed()
  .then(async () => {
    await closePool();
    process.exit(0);
  })
  .catch(async (error) => {
    // eslint-disable-next-line no-console
    console.error('❌ seed failed:', error.message);
    await closePool();
    process.exit(1);
  });