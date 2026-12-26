/**
 * @file apps/web/next.config.js
 *
 * Next.js configuration.
 *
 * - Dev (`next dev`): rewrite `/api/v1/*` → `http://localhost:4000/api/v1/*`
 *   so the browser only talks to :3000 and the API proxy is transparent.
 * - Prod (Vercel): the repo-root `vercel.json` routes `/api/v1/*` directly to
 *   the serverless API function. Next's own rewrites are NOT applied in that
 *   case because requests to `/api/v1/*` never reach the Next function.
 * - `transpilePackages` — compile the `@babi/shared` workspace as part of
 *   the app bundle.
 */

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,

  // Compile the shared workspace package as part of the app bundle.
  transpilePackages: ['@babi/shared'],

  async rewrites() {
    // Only apply dev rewrites — in production, `vercel.json` routes /api/v1/*
    // to the serverless API function before reaching Next.js.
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