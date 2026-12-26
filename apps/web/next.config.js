/**
 * @file apps/web/next.config.js
 *
 * Next.js configuration.
 *
 * - Dev (`next dev`): rewrite `/api/v1/*` to `http://localhost:4000/api/v1/*`.
 *   The browser talks to :3000 only.
 * - Prod (Vercel): no rewrites — the `/api/v1/[...path]/route.js` proxy handles
 *   forwarding to `API_ORIGIN`. This matches the MAREFIYAYE deployment pattern
 *   (web project proxies to API project via env var).
 * - `transpilePackages`: compile the `@babi/shared` workspace as part of the
 *   app bundle.
 */

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,

  transpilePackages: ['@babi/shared'],

  async rewrites() {
    // Dev-only — production uses the catch-all route.js proxy.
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