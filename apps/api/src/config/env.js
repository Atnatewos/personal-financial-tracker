/**
 * @file apps/api/src/config/env.js
 *
 * Centralised, validated environment configuration for the API.
 *
 * Every value the API reads from `process.env` is parsed and validated here.
 * Nothing outside this module should touch `process.env` directly.
 */

const path = require('path');

// __dirname = apps/api/src/config → ../../../../ = repo root (babi-financials/)
require('dotenv').config({ path: path.resolve(__dirname, '../../../../.env') });

/**
 * Read a required env var; throw with a clear message when missing.
 * @param {string} key
 * @returns {string}
 */
function required(key) {
  const value = process.env[key];
  if (!value || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

/**
 * Read an optional env var with a typed default.
 * @param {string} key
 * @param {string} fallback
 * @returns {string}
 */
function optional(key, fallback) {
  const value = process.env[key];
  return value === undefined || value === '' ? fallback : value;
}

/**
 * Parse an integer env var, throwing on NaN.
 * @param {string} key
 * @param {number} fallback
 * @returns {number}
 */
function int(key, fallback) {
  const raw = optional(key, String(fallback));
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) {
    throw new Error(`Environment variable ${key} must be an integer, got "${raw}"`);
  }
  return parsed;
}

/**
 * Parse a boolean env var ("true"/"false"/"1"/"0").
 * @param {string} key
 * @param {boolean} fallback
 * @returns {boolean}
 */
function bool(key, fallback) {
  const raw = optional(key, String(fallback)).toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(raw)) return true;
  if (['false', '0', 'no', 'off'].includes(raw)) return false;
  throw new Error(`Environment variable ${key} must be a boolean, got "${raw}"`);
}

const nodeEnv = optional('NODE_ENV', 'development');
const isProduction = nodeEnv === 'production';

const config = {
  nodeEnv,
  isProduction,

  api: {
    port: int('API_PORT', 4000),
    host: optional('API_HOST', '0.0.0.0'),
    basePath: optional('API_BASE_PATH', '/api/v1'),
    // Optional explicit CORS allowlist (comma-separated). When empty, the app
    // auto-detects allowed origins from the incoming request (same-origin +
    // RFC1918/vercel/localhost dev) — see apps/api/src/app.js.
    corsOrigins: optional('API_CORS_ORIGINS', '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  },

  database: {
    url: required('DATABASE_URL'),
    ssl: bool('DATABASE_SSL', isProduction),
    poolMax: int('DATABASE_POOL_MAX', 10),
  },

  auth: {
    sessionSecret: required('SESSION_SECRET'),
    sessionTtlHours: int('SESSION_TTL_HOURS', 720),
    pinHashRounds: int('PIN_HASH_ROUNDS', 10),
  },

  app: {
    timezone: optional('APP_TIMEZONE', 'Africa/Addis_Ababa'),
    currency: optional('APP_CURRENCY', 'ETB'),
    allowOverdraft: bool('APP_ALLOW_OVERDRAFT', false),
  },

  rateLimit: {
    windowMs: int('RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000),
    max: int('RATE_LIMIT_MAX', 300),
    authMax: int('AUTH_RATE_LIMIT_MAX', 20),
  },

  cloudinary: {
    cloudName: optional('CLOUDINARY_CLOUD_NAME', ''),
    apiKey: optional('CLOUDINARY_API_KEY', ''),
    apiSecret: optional('CLOUDINARY_API_SECRET', ''),
    folder: optional('CLOUDINARY_FOLDER', 'babi-financials/receipts'),
  },

  seed: {
    // Default PIN for the singleton user on first boot. Change immediately in
    // Settings after first login.
    defaultPin: optional('APP_DEFAULT_PIN', '0000'),
  },
};

// Feature flag derived from config — never from process.env at call sites.
config.cloudinary.enabled = Boolean(
  config.cloudinary.cloudName && config.cloudinary.apiKey && config.cloudinary.apiSecret
);

module.exports = config;