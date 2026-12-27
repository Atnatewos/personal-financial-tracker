/**
 * @file apps/api/src/db/pool.js
 *
 * PostgreSQL connection pool and query helpers.
 */

const { Pool, types } = require('pg');
const env = require('../config/env');

types.setTypeParser(1700, (value) => (value === null ? null : Number.parseFloat(value)));

const pool = new Pool({
  connectionString: env.database.url,
  ssl: env.database.ssl ? { rejectUnauthorized: false } : false,
  max: env.database.poolMax,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10_000,
  application_name: 'babi-financials-api',
});

pool.on('error', (err) => {
  // eslint-disable-next-line no-console
  console.error('[babi-api] postgres pool error:', err.code || err.message);
});

/**
 * Execute a parameterized SQL query. Retries once on ECONNRESET.
 * @param {string} text
 * @param {unknown[]} [params]
 */
async function query(text, params = []) {
  try {
    return await pool.query(text, params);
  } catch (err) {
    if (err && err.code === 'ECONNRESET') {
      return pool.query(text, params);
    }
    throw err;
  }
}

/**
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

async function closePool() {
  await pool.end();
}

module.exports = { pool, query, withTransaction, closePool };