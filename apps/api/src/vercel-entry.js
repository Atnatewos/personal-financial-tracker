/**
 * @file apps/api/src/vercel-entry.js
 *
 * Vercel serverless entry point for the Express API.
 *
 * Vercel's Node runtime expects the module to either:
 *   - `module.exports = app` (Express app is already a `(req, res)` handler)
 *   - `module.exports = (req, res) => { ... }`
 *
 * We export the raw Express app. Vercel mounts it as a serverless function
 * and routes `/api/v1/*` to it (see root `vercel.json`).
 *
 * IMPORTANT: this file does NOT call `startServer()` — no HTTP server is
 * created. On Vercel the platform owns the listening socket.
 */

require('dotenv').config({
  path: require('path').resolve(__dirname, '../../../../.env'),
});

const { createApp } = require('./app');

// Build the Express app once at cold-start. Vercel reuses this module across
// invocations while the function is warm.
const app = createApp();

module.exports = app;