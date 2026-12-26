/**
 * PostgreSQL connection pool and query helpers.
 *
 * Every query in the API goes through `query()` or `withTransaction()`.
 * - `query(text, params)`      — parameterized single query ($1, $2, ...)
 * - `withTransaction(fn)`      — BEGIN / COMMIT / ROLLBACK wrapper
 *
 * No raw string interpolation anywhere. Callers pass values as `params`.
 */

const { Pool, types } = require('pg');
const env = require('../config/env');

// Return NUMERIC columns as JS numbers instead of strings. Postgres sends
// NUMERIC as text by default; for a finance app we want arithmetic to Just Work.
// Values fit safely within JS Number precision (max ~99,999,999.99).
types.setTypeParser(1700, (value) => (value === null ? null : Number.parseFloat(value)));

const pool = new Pool({
  connectionString: env.database.url,
  ssl: env.database.ssl ? { rejectUnauthorized: false } : false,
  max: env.database.poolMax,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  application_name: 'babi-financials-api',
});

// Surface pool-level errors so they don't vanish silently.
pool.on('error', (err) => {
  // eslint-disable-next-line no-console
  console.error('[babi-api] unexpected postgres pool error:', err);
});

/**
 * Execute a parameterized SQL query.
 * @param {string} text SQL with $1, $2 placeholders
 * @param {unknown[]} [params]
 * @returns {Promise<import('pg').QueryResult>}
 */
async function query(text, params = []) {
  return pool.query(text, params);
}

/**
 * Run a function inside a database transaction.
 * Rolls back automatically if the callback throws.
 * @template T
 * @param {(client: import('pg').PoolClient) => Promise<T>} fn
 * @returns {Promise<T>}
 */
async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      // eslint-disable-next-line no-console
      console.error('[babi-api] rollback failed:', rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Gracefully close all pool connections (used on shutdown and by scripts).
 * @returns {Promise<void>}
 */
async function closePool() {
  await pool.end();
}

module.exports = { pool, query, withTransaction, closePool };