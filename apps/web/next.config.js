/**
 * @file apps/web/next.config.js
 *
 * Next.js configuration.
 *
 * Rewrites:
 *  - Dev (`next dev`): `/api/v1/*` → `http://localhost:4000/api/v1/*`.
 *    Local development proxies straight to the API process.
 *  - Prod on Vercel: root `vercel.json` routes `/api/v1/*` directly to the
 *    API serverless function before Next.js ever sees the request, so this
 *    rewrite is a no-op there.
 *  - Prod local testing (`next start`): `/api/v1/*` → `route.js` proxy
 *    (`src/app/api/v1/[...path]/route.js`) which auto-detects the upstream.
 *
 * Headers: cache policy for the service worker + manifest.
 */

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ['@babi/shared'],

  async rewrites() {
    if (process.env.NODE_ENV === 'production') return [];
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