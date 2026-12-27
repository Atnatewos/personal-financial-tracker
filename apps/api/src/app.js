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
 * Works in two modes:
 *   1. Explicit allowlist (env.api.corsOrigins) — if `API_CORS_ORIGINS` is set
 *      (comma-separated), only those origins are allowed.
 *   2. Auto-detect (default) — allows:
 *        - Same-origin requests (browser Origin matches Host header)
 *        - Subdomains of the deployment's own domain (*.vercel.app when the API
 *          itself is hosted on *.vercel.app)
 *        - Localhost / 127.0.0.1 / ::1 on any port (local development)
 *
 * This lets the app run on `babifinance.vercel.app`, preview URLs, custom
 * domains, and localhost without changing any environment variables.
 *
 * @param {string | undefined} requestOrigin
 * @param {import('express').Request} req
 * @param {(err: Error | null, allow?: boolean) => void} callback
 */
function corsOriginResolver(requestOrigin, req, callback) {
  // No Origin header (curl, server-to-server, same-origin GET without preflight)
  if (!requestOrigin) return callback(null, true);

  // 1. Explicit allowlist takes precedence when configured.
  if (env.api.corsOrigins.length > 0) {
    return callback(null, env.api.corsOrigins.includes(requestOrigin));
  }

  try {
    const parsedOrigin = new URL(requestOrigin);
    const hostHeader = req.headers.host || '';
    const forwardedHost = (req.headers['x-forwarded-host'] || '').toString().split(',')[0].trim();

    // 2. Same-origin: browser Origin matches the Host serving this request.
    const requestHosts = [hostHeader, forwardedHost].filter(Boolean);
    if (requestHosts.includes(parsedOrigin.host)) {
      return callback(null, true);
    }

    // 3. Local development (any port on loopback)
    if (
      parsedOrigin.hostname === 'localhost' ||
      parsedOrigin.hostname === '127.0.0.1' ||
      parsedOrigin.hostname === '::1'
    ) {
      return callback(null, true);
    }

    // 4. Vercel deployments: allow sibling *.vercel.app origins when the API
    //    itself is served from a vercel.app host.
    if (
      requestHosts.some((h) => h.endsWith('.vercel.app')) &&
      parsedOrigin.hostname.endsWith('.vercel.app')
    ) {
      return callback(null, true);
    }

    // 5. Custom domain deployments: if the Host header is our own custom
    //    domain (not vercel.app), allow only exact same-origin. Any other
    //    third-party origin is rejected.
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
// Vercel's serverless runtime imports the entry file (`apps/api/index.js`) and
// uses its default export as the request handler.
//
// Note: `apps/api/src/server.js` (local dev) still calls `createApp()` and
// `app.listen()` — nothing changes for local development.
module.exports.default = createApp();