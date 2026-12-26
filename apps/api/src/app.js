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
      origin: env.api.corsOrigin,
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