/**
 * @file apps/api/src/server.js
 *
 * Local development HTTP bootstrap.
 *
 * This file is the `dev`/`start` entry for `apps/api`. It builds the
 * Express app via `createApp()` and calls `startServer(app, options)`.
 *
 * `startServer` is exported as well so tests or tooling can mount the
 * same http.Server without re-running the top-level boot. The Vercel
 * serverless entry lives in `apps/api/index.js` and does NOT import
 * this file — it exports the Express app directly and Vercel owns the
 * socket.
 */

const env = require('./config/env');
const { createApp } = require('./app');

/**
 * Start the HTTP server.
 * @param {import('express').Express} app
 * @param {{ port: number, host: string }} options
 * @returns {import('http').Server}
 */
function startServer(app, { port, host }) {
  const http = require('http');
  const server = http.createServer(app);

  server.listen(port, host, () => {
    // eslint-disable-next-line no-console
    console.log(
      `[babi-api] listening on http://${host}:${port}${env.api.basePath} (${env.nodeEnv})`
    );
  });

  // Graceful shutdown: stop accepting connections, then exit.
  const shutdown = (signal) => {
    // eslint-disable-next-line no-console
    console.log(`[babi-api] received ${signal}, shutting down...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return server;
}

/**
 * Boot the API in-process. Only runs when this file is executed directly
 * (`node src/server.js`, `node --watch src/server.js`). When imported by
 * tests or other modules, callers get `startServer` without side effects.
 */
function boot() {
  const app = createApp();
  startServer(app, { port: env.api.port, host: env.api.host });
}

if (require.main === module) {
  boot();
}

module.exports = { startServer, boot };