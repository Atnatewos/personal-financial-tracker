/**
 * Cloudinary signed upload service (feature-flagged).
 *
 * The browser requests a signature from POST /uploads/sign, then uploads the
 * file directly to Cloudinary using the signature. The API never proxies the
 * file bytes.
 *
 * Disabled by default — set CLOUDINARY_* env vars to enable. When disabled,
 * `signUpload()` throws a clear error so the frontend can hide the upload UI.
 */

const crypto = require('node:crypto');
const env = require('../config/env');
const { httpError } = require('../utils/response');
const { ERROR_CODES } = require('../config/constants');

/**
 * Create a Cloudinary signed upload payload.
 * @param {{ folder?: string }} [opts]
 * @returns {{ timestamp: number, signature: string, apiKey: string, cloudName: string, folder: string }}
 */
function signUpload(opts = {}) {
  if (!env.cloudinary.enabled) {
    throw httpError('Receipt uploads are not enabled', ERROR_CODES.FORBIDDEN, 403);
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = opts.folder || env.cloudinary.folder;

  // Cloudinary signature: sha1 of sorted "key=value&key=value" + api_secret
  const params = { folder, timestamp };
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');

  const signature = crypto
    .createHash('sha1')
    .update(toSign + env.cloudinary.apiSecret)
    .digest('hex');

  return {
    timestamp,
    signature,
    apiKey: env.cloudinary.apiKey,
    cloudName: env.cloudinary.cloudName,
    folder,
  };
}

module.exports = { signUpload };