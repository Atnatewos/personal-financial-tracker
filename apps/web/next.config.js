/**
 * Next.js configuration.
 *
 * - Transpiles the shared workspace package.
 * - In development, rewrites /api/v1/* to the local Express server so the
 *   browser only ever talks to :3000. In production, the catch-all route
 *   handler (src/app/api/v1/[...path]/route.js) forwards to API_ORIGIN.
 */

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,

  // Compile the shared workspace package as part of the app bundle.
  transpilePackages: ['@babi/shared'],

  async rewrites() {
    // Only apply dev rewrites when running locally. In production the
    // catch-all route handler performs the proxy with full method support.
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