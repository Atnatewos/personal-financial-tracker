/**
 * @file apps/web/next.config.js
 *
 * Next.js configuration.
 *
 * - Dev (`next dev`): rewrites `/api/v1/*` → `http://localhost:4000/api/v1/*`.
 *   The browser only talks to :3000; Next proxies to the API server.
 * - Prod (Vercel): NO rewrites. The root `vercel.json` routes `/api/v1/*`
 *   directly to the API serverless function — requests never reach Next.js.
 * - `transpilePackages`: compile `@babi/shared` as part of the app bundle.
 */

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ['@babi/shared'],

  async rewrites() {
    // Dev only — prod uses root vercel.json routes.
    if (process.env.NODE_ENV === 'production') return [];
    const apiOrigin = process.env.API_ORIGIN || 'http://localhost:4000';
    return [
      {
        source: '/api/v1/:path*',
        destination: `${apiOrigin}/api/v1/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;