/**
 * HTTP server bootstrap.
 *
 * Wraps Express in a Node http.Server with graceful shutdown handling.
 */

const http = require('http');
const env = require('./config/env');

/**
 * Start the HTTP server.
 * @param {import('express').Express} app
 * @param {{ port: number, host: string }} options
 * @returns {import('http').Server}
 */
function startServer(app, { port, host }) {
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

module.exports = { startServer };