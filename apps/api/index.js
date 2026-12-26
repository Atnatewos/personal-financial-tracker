/**
 * @file apps/api/index.js
 *
 * Vercel serverless entry point for the Express API.
 *
 * Vercel's @vercel/node runtime treats the default export of this file as the
 * request handler. Express's `app` IS already a `(req, res)` handler — so
 * exporting the built app is all that's needed.
 *
 * IMPORTANT: this file does NOT call `app.listen()`. Vercel owns the socket.
 * For local dev, use `apps/api/src/server.js` (started by `npm run dev:api`).
 */

require('dotenv').config({
  path: require('path').resolve(__dirname, '../../../.env'),
});

const { createApp } = require('./src/app');

module.exports = createApp();