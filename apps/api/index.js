/**
 * Babi Financials — API local entry point.
 *
 * Loads environment, builds the Express app, and starts the HTTP server.
 * On Vercel serverless, `src/app.js` is imported directly instead — this
 * file is only used for local development and traditional Node hosts.
 */

// Load the monorepo-root .env for local development before any config module
// reads process.env. Must be the very first import.
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });

const { createApp } = require('./src/app');
const { startServer } = require('./src/server');
const env = require('./src/config/env');

const app = createApp();
startServer(app, { port: env.api.port, host: env.api.host });