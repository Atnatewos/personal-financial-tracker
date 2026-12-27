/**
 * @file apps/web/next.config.js
 *
 * Next.js configuration.
 *
 * Rewrites:
 *  - Dev (`next dev`):   `/api/v1/*` → API_ORIGIN
 *  - Prod (`next start`): same rewrite, for local prod testing. On Vercel,
 *    the root `vercel.json` handles `/api/v1/*` before Next.js ever sees
 *    the request, so this rewrite is a no-op in production there.
 *
 * Headers: cache policy for the service worker + manifest.
 */

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ['@babi/shared'],

  async rewrites() {
    const apiOrigin = process.env.API_ORIGIN || 'http://localhost:4000';
    return [
      {
        source: '/api/v1/:path*',
        destination: `${apiOrigin}/api/v1/:path*`,
      },
    ];
  },

  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
      {
        source: '/manifest.json',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=3600' }],
      },
    ];
  },
};

module.exports = nextConfig;