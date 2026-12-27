/**
 * @file apps/web/src/lib/api.js
 *
 * API client — fetch wrapper for /api/v1.
 *
 * - Prepends `env.apiBase` to every path
 * - Includes credentials (session cookie) on every request
 * - Sends/parses JSON automatically
 * - Normalizes errors to `{ error, code, status }` shape
 * - Retries idempotent requests (GET/DELETE) on transient network failures
 *   using the policy in `appConfig.api.{retryAttempts, retryDelayMs, retryOnCodes}`
 */

import { env } from './env';
import { appConfig } from '@babi/shared/config';

/**
 * Build a full URL from a path.
 * @param {string} path
 * @returns {string}
 */
function buildUrl(path) {
  const base = env.apiBase.replace(/\/$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${cleanPath}`;
}

/**
 * Is this error retryable according to the current retry policy?
 * @param {any} err
 * @returns {boolean}
 */
function isRetryable(err) {
  if (!err) return false;
  if (err.code && appConfig.api.retryOnCodes.includes(err.code)) return true;
  // Native fetch throws TypeError with cause.code on network errors.
  if (err.cause && err.cause.code && appConfig.api.retryOnCodes.includes(err.cause.code)) {
    return true;
  }
  return false;
}

/**
 * Wait for `ms` milliseconds.
 * @param {number} ms
 */
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Core request handler with idempotent retry.
 * @param {string} method
 * @param {string} path
 * @param {unknown} [body]
 * @returns {Promise<any>}
 */
async function request(method, path, body) {
  const url = buildUrl(path);
  const isIdempotent = method === 'GET' || method === 'DELETE';
  const attempts = isIdempotent ? appConfig.api.retryAttempts + 1 : 1;

  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        method,
        credentials: 'include',
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
        cache: 'no-store',
      });

      const contentType = response.headers.get('content-type') || '';
      let payload = null;
      if (contentType.includes('application/json')) {
        payload = await response.json().catch(() => null);
      }

      if (!response.ok) {
        const err = new Error((payload && payload.error) || response.statusText);
        err.code = payload && payload.code;
        err.status = response.status;
        throw err;
      }

      return payload;
    } catch (err) {
      lastError = err;
      if (attempt < attempts - 1 && isRetryable(err)) {
        await delay(appConfig.api.retryDelayMs);
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: (path) => request('DELETE', path),
};