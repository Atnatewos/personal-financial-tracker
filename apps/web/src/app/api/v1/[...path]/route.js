/**
 * @file apps/web/src/app/api/v1/[...path]/route.js
 *
 * Catch-all Next.js route that proxies `/api/v1/*` to the deployed Express API.
 * Runs in the Next.js serverless runtime (Node.js, not Edge).
 *
 * Why this file exists:
 *   - The browser talks to the web origin only (one URL, one domain)
 *   - In production, requests to `/api/v1/*` are forwarded to the API project
 *     (`API_ORIGIN` env var — set in Vercel)
 *   - In development, `next.config.js` rewrites `/api/v1/*` to localhost:4000
 *     so this file isn't actually hit during `next dev` — it exists purely for
 *     production deployment
 *
 * The tricky parts (all handled below):
 *   - Cookie header must be re-injected (Web API Request strips it)
 *   - Set-Cookie headers must be appended individually (Headers drops duplicates)
 *   - Cookie Domain must be stripped so cookies attach to the web domain
 *   - Cookie Path must be rewritten to `/` so they're sent on every request
 *   - Body must be streamed for non-GET methods
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const FORWARDED_HEADERS_TO_REMOVE = [
  'connection',
  'content-length',
  'host',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
];

const RESPONSE_HEADERS_TO_REMOVE = [
  ...FORWARDED_HEADERS_TO_REMOVE,
  'content-encoding',
];

/**
 * Forward an incoming request to the Express API.
 * @param {Request} request
 * @param {{ params: { path: string[] } }} context
 * @returns {Promise<Response>}
 */
async function proxyRequest(request, context) {
  try {
    const apiOrigin = process.env.API_ORIGIN;
    if (!apiOrigin) {
      throw new Error('API_ORIGIN is not configured');
    }

    const apiBase = new URL(apiOrigin);
    if (!['https:', 'http:'].includes(apiBase.protocol)) {
      throw new Error('Invalid API origin protocol');
    }
    if (process.env.NODE_ENV === 'production' && apiBase.protocol !== 'https:') {
      throw new Error('Production API connections must use HTTPS');
    }

    const { path = [] } = await context.params;
    const incomingUrl = new URL(request.url);
    const pathSegments = Array.isArray(path)
      ? path.map((s) => encodeURIComponent(s))
      : [];
    const requestedPath = pathSegments.join('/');
    const apiPrefix = apiBase.pathname.replace(/\/+$/, ''); // e.g. /api/v1

    const upstreamUrl = new URL(
      `${apiPrefix}/${requestedPath}${incomingUrl.search}`,
      apiBase.origin
    );

    const requestHeaders = new Headers(request.headers);
    for (const h of FORWARDED_HEADERS_TO_REMOVE) requestHeaders.delete(h);

    requestHeaders.set('x-forwarded-host', incomingUrl.host);
    requestHeaders.set('x-forwarded-proto', incomingUrl.protocol.replace(':', ''));

    const hasBody = !['GET', 'HEAD'].includes(request.method);

    const upstreamResponse = await fetch(upstreamUrl, {
      method: request.method,
      headers: requestHeaders,
      body: hasBody ? await request.arrayBuffer() : undefined,
      cache: 'no-store',
      redirect: 'manual',
    });

    const responseHeaders = new Headers(upstreamResponse.headers);
    for (const h of RESPONSE_HEADERS_TO_REMOVE) responseHeaders.delete(h);
    responseHeaders.set('cache-control', 'no-store');

    // Preserve each Set-Cookie header independently and strip Domain / rewrite
    // Path so cookies attach to the web domain and are sent on every request.
    const setCookies =
      typeof upstreamResponse.headers.getSetCookie === 'function'
        ? upstreamResponse.headers.getSetCookie()
        : [];

    for (const rawCookie of setCookies) {
      let cookie = rawCookie.replace(/;\s*Domain=[^;]*/gi, '');
      cookie = cookie.replace(/;\s*Path=\/api\/v1\/auth\b/gi, '; Path=/');
      responseHeaders.append('set-cookie', cookie);
    }

    const body =
      request.method === 'HEAD' ||
      upstreamResponse.status === 204 ||
      upstreamResponse.status === 304
        ? null
        : await upstreamResponse.arrayBuffer();

    return new Response(body, {
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error('[api-proxy] request failed:', {
      message: error?.message,
      method: request.method,
    });
    return Response.json(
      {
        error: 'The API service is temporarily unavailable',
        code: 'UPSTREAM_UNAVAILABLE',
      },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
export const OPTIONS = proxyRequest;
export const HEAD = proxyRequest;