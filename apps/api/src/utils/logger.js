/**
 * Minimal structured logger.
 *
 * Development: readable single-line logs.
 * Production: JSON lines (one object per line) so log aggregators can parse.
 */

const env = require('../config/env');

/**
 * @param {string} level
 * @param {string} message
 * @param {object} [meta]
 */
function log(level, message, meta = {}) {
  if (env.isProduction) {
    // eslint-disable-next-line no-console
    console.log(JSON.stringify({ ts: new Date().toISOString(), level, message, ...meta }));
  } else {
    // eslint-disable-next-line no-console
    console.log(`[babi-api][${level}] ${message}`, Object.keys(meta).length ? meta : '');
  }
}

module.exports = {
  info: (message, meta) => log('info', message, meta),
  warn: (message, meta) => log('warn', message, meta),
  error: (message, meta) => log('error', message, meta),
};