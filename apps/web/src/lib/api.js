/**
 * API client — fetch wrapper for /api/v1.
 *
 * - Prepends `env.apiBase` to every path
 * - Includes credentials (session cookie) on every request
 * - Sends/parses JSON automatically
 * - Normalizes errors to `{ error, code, status }` shape
 *
 * Usage:
 *   await api.get('/wallets');
 *   await api.post('/transactions', { ... });
 *   await api.patch('/wallets/1', { name: 'Cash' });
 *   await api.delete('/transactions/5');
 */

import { env } from './env';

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
 * Core request handler.
 * @param {string} method
 * @param {string} path
 * @param {unknown} [body]
 * @returns {Promise<any>}
 */
async function request(method, path, body) {
  const response = await fetch(buildUrl(path), {
    method,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });

  // Parse JSON if present (some responses — e.g. CSV — are not JSON)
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
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: (path) => request('DELETE', path),
};