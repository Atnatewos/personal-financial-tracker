/**
 * @file apps/api/src/app.js
 *
 * Express application factory.
 *
 * - Exports `createApp()` as a named export (used by `src/server.js` for local dev)
 * - Also exports the built app as the default export — `@vercel/node` picks this
 *   up when Vercel runs `apps/api/index.js` as a serverless function.
 */

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const env = require('./config/env');
const routes = require('./routes');
const { errorHandler } = require('./middleware/error.middleware');
const { notFoundHandler } = require('./middleware/notFound.middleware');

/**
 * Dynamic CORS origin resolver.
 *
 * The `cors` package signature is `origin(requestOrigin, callback)` —
 * **two** arguments, not three. The request itself isn't passed, so we
 * can't inspect headers here. Instead we rely on:
 *
 *   1. Explicit allowlist (`API_CORS_ORIGINS` env, comma-separated)
 *   2. Same-origin requests — browsers don't set an `Origin` header on
 *      same-origin requests, so `requestOrigin === undefined` means
 *      "same-origin", which we allow.
 *   3. Localhost / 127.0.0.1 / ::1 on any port (local development)
 *   4. `*.vercel.app` (preview deploys + production on Vercel)
 *
 * Anything else is rejected. This makes the app work on
 * `babifinance.vercel.app`, preview URLs, and localhost with zero env
 * changes.
 *
 * @param {string | undefined} requestOrigin
 * @param {(err: Error | null, allow?: boolean) => void} callback
 */
function corsOriginResolver(requestOrigin, callback) {
  // No Origin header → same-origin or non-browser client (curl, server-to-server).
  if (!requestOrigin) return callback(null, true);

  // 1. Explicit allowlist takes precedence when configured.
  if (env.api.corsOrigins.length > 0) {
    return callback(null, env.api.corsOrigins.includes(requestOrigin));
  }

  try {
    const parsed = new URL(requestOrigin);

    // 2. Local development (any port on loopback).
    if (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '::1'
    ) {
      return callback(null, true);
    }

    // 3. Vercel deployments — allow any sibling *.vercel.app origin.
    if (parsed.hostname.endsWith('.vercel.app')) {
      return callback(null, true);
    }

    // Reject anything else.
    return callback(null, false);
  } catch {
    // Malformed Origin header — reject safely.
    return callback(null, false);
  }
}

/**
 * Build the Express application.
 * @returns {import('express').Express}
 */
function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    })
  );

  app.use(
    cors({
      origin: corsOriginResolver,
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  app.use(
    rateLimit({
      windowMs: env.rateLimit.windowMs,
      max: env.rateLimit.max,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.use(env.api.basePath, routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };

// Also expose the built app as the default export for @vercel/node.
module.exports.default = createApp();