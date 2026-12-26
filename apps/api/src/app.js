/**
 * Express application factory.
 *
 * `createApp()` returns a fully configured Express instance with security
 * middleware, body parsing, cookie handling, rate limiting, and versioned
 * routes mounted under the configured base path.
 *
 * Kept free of `app.listen()` so it can be used both by the local server
 * (src/server.js) and by a serverless adapter.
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
 * Build the Express application.
 * @returns {import('express').Express}
 */
function createApp() {
  const app = express();

  // Behind Vercel/other proxies: trust the first hop so req.ip and rate
  // limiting behave correctly.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // ---- Security headers ----
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false, // API only — CSP is the web app's concern
    })
  );

  // ---- CORS ----
  // In production the web app and API are same-origin through the proxy, but
  // the explicit origin keeps local dev and direct API access working.
  app.use(
    cors({
      origin: env.api.corsOrigin,
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    })
  );

  // ---- Body & cookies ----
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  // ---- Global rate limiting ----
  app.use(
    rateLimit({
      windowMs: env.rateLimit.windowMs,
      max: env.rateLimit.max,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  // ---- Routes ----
  app.use(env.api.basePath, routes);

  // ---- 404 + error handling (must be last) ----
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };