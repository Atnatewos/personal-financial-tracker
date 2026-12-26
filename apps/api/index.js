/**
 * @file apps/api/index.js
 *
 * Vercel serverless entry point for the Express API.
 *
 * Vercel's @vercel/node runtime treats the default export of this file as the
 * request handler. Express's app IS already a `(req, res)` handler — so
 * exporting the built app is all that's needed.
 *
 * IMPORTANT: this file must NOT call `app.listen()`. Vercel owns the socket.
 * For local development, use `apps/api/src/server.js` (via `npm run dev:api`).
 *
 * Flow:
 *   Vercel root `vercel.json` routes /api/v1/*  →  this file  →  Express app
 *   ─────────────────────────────────────────────────────────────────────
 *   Browser  ──▶  https://<project>.vercel.app/api/v1/health
 *                 ▼
 *              Vercel route
 *                 ▼
 *              apps/api/index.js (this file)
 *                 ▼
 *              createApp()  →  Express handles the request
 */

const path = require('node:path');

// Load the monorepo-root .env for local runs of this file (Vercel injects env
// vars directly, but keeping dotenv here makes `node apps/api/index.js` work
// on a dev machine too).
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const { createApp } = require('./src/app');

// Express app is the handler. Vercel will call it with (req, res) — no
// listening socket needed.
module.exports = createApp();