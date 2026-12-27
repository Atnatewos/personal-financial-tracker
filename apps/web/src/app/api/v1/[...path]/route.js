/**
 * @file apps/web/src/app/api/v1/[...path]/route.js
 *
 * Catch-all Next.js route that proxies `/api/v1/*` to the Express API.
 * Runs in the Next.js serverless runtime (Node.js, not Edge).
 *
 * Upstream resolution (auto-detect, no env required):
 *   1. `API_ORIGIN` env var if set (explicit override for local prod testing)
 *   2. Else, derive from the incoming request:
 *        - On Vercel: `https://${VERCEL_URL}/api/v1`
 *        - Else: `${proto}://${host}/api/v1` (self-proxy via vercel.json)
 *
 * On Vercel, `vercel.json` routes `/api/v1/*` directly to the Express
 * serverless function before this route is ever hit. This file exists for
 * local prod testing (`next start`) and as a fallback if Vercel routing ever
 * sends `/api/v1/*` through Next.
 *
 * Cookie handling:
 *   - Preserves each Set-Cookie header independently
 *   - Strips `Domain` so cookies bind to the web host serving the response
 *   - Rewrites `Path=/api/v1/auth` → `Path=/` so cookies attach to every route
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
 * Resolve the upstream API base URL for the current request.
 * @param {Request} request
 * @returns {string}
 */
function resolveUpstreamOrigin(request) {
  // 1. Explicit override (local prod testing, or custom deployments)
  if (process.env.API_ORIGIN) {
    return process.env.API_ORIGIN;
  }

  // 2. Vercel runtime — the deployment URL is available as VERCEL_URL
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  // 3. Fall back to the request's own origin (self-proxy via vercel.json)
  const url = new URL(request.url);
  return url.origin;
}

/**
 * Forward an incoming request to the Express API.
 * @param {Request} request
 * @param {{ params: { path: string[] } }} context
 * @returns {Promise<Response>}
 */
async function proxyRequest(request, context) {
  try {
    const apiOrigin = resolveUpstreamOrigin(request);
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
    const apiPrefix = apiBase.pathname.replace(/\/+$/, '') || '/api/v1';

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