/**
 * SQL migration runner.
 *
 * - Reads every `migrations/NNN_*.sql` file in lexicographic order
 * - Tracks applied migrations in `_migrations` (filename + checksum + applied_at)
 * - Each migration runs inside its own transaction
 * - Checksums prevent editing an applied migration — add a new one instead
 *
 * Exposed as `runMigrations({ reset })` for use by scripts/migrate.js.
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { Pool } = require('pg');

const env = require('../config/env');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

/**
 * Compute the SHA-256 checksum of a migration file.
 * @param {string} content
 * @returns {string}
 */
function checksum(content) {
  return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * Ensure the bookkeeping table exists.
 * @param {import('pg').PoolClient} client
 */
async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      filename    TEXT PRIMARY KEY,
      checksum    TEXT NOT NULL,
      applied_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

/**
 * Run all pending migrations.
 * @param {{ reset?: boolean }} [options]
 * @returns {Promise<{ applied: string[], skipped: string[] }>}
 */
async function runMigrations(options = {}) {
  const reset = Boolean(options.reset);

  const pool = new Pool({
    connectionString: env.database.url,
    ssl: env.database.ssl ? { rejectUnauthorized: false } : false,
  });

  const client = await pool.connect();
  try {
    await ensureMigrationsTable(client);

    if (reset) {
      // eslint-disable-next-line no-console
      console.log('[migrate] --reset: truncating _migrations (does NOT drop tables)');
      await client.query('TRUNCATE _migrations');
    }

    // Only numbered migrations (001_*, 002_*, ...). `seed.sql` lives in the
    // parent db/ directory and is run explicitly by scripts/seed.js — never by
    // the migration runner, so schema and data stay separable.
    const files = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((f) => /^\d{3}_.+\.sql$/.test(f))
      .sort();

    const { rows: appliedRows } = await client.query(
      'SELECT filename, checksum FROM _migrations'
    );
    const appliedMap = new Map(appliedRows.map((r) => [r.filename, r.checksum]));

    const applied = [];
    const skipped = [];

    for (const filename of files) {
      const fullPath = path.join(MIGRATIONS_DIR, filename);
      const sql = fs.readFileSync(fullPath, 'utf8');
      const sum = checksum(sql);
      const already = appliedMap.get(filename);

      if (already) {
        if (already !== sum) {
          throw new Error(
            `Migration ${filename} was modified after being applied. ` +
              `Never edit applied migrations — create a new one instead.`
          );
        }
        skipped.push(filename);
        continue;
      }

      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query(
          'INSERT INTO _migrations (filename, checksum) VALUES ($1, $2)',
          [filename, sum]
        );
        await client.query('COMMIT');
        applied.push(filename);
        // eslint-disable-next-line no-console
        console.log(`[migrate] applied: ${filename}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw new Error(`Migration ${filename} failed: ${error.message}`);
      }
    }

    return { applied, skipped };
  } finally {
    client.release();
    await pool.end();
  }
}

// Allow running directly: `node src/db/migrate.js [--reset]`
if (require.main === module) {
  const reset = process.argv.includes('--reset');
  runMigrations({ reset })
    .then(({ applied, skipped }) => {
      // eslint-disable-next-line no-console
      console.log(
        `[migrate] done — applied ${applied.length}, skipped ${skipped.length}`
      );
      process.exit(0);
    })
    .catch((error) => {
      // eslint-disable-next-line no-console
      console.error('[migrate] error:', error.message);
      process.exit(1);
    });
}

module.exports = { runMigrations };