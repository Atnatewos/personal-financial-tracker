/**
 * Catch-all proxy from Next.js to the Express API.
 *
 * The browser only ever talks to the web origin. Every /api/v1/* request is
 * forwarded to API_ORIGIN preserving method, headers, cookies, query string
 * and body. This is the single coupling point between web and api — changing
 * the backend host is a one-line env change.
 */

import { NextResponse } from 'next/server';

// Node runtime: required for streaming bodies and full header control.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Forward an incoming request to the Express API.
 * @param {Request} request
 * @param {{ params: { path: string[] } }} context
 * @returns {Promise<Response>}
 */
async function proxy(request, context) {
  const apiOrigin = process.env.API_ORIGIN || 'http://localhost:4000';
  const { path } = await context.params;
  const upstreamPath = Array.isArray(path) ? path.join('/') : String(path || '');

  const targetUrl = new URL(
    `/api/v1/${upstreamPath}${request.nextUrl.search}`,
    apiOrigin
  );

  // Copy headers, drop hop-by-hop headers that must not be forwarded.
  const headers = new Headers(request.headers);
  headers.delete('host');
  headers.delete('connection');
  headers.delete('content-length');

  // Preserve the original client IP for API logging / rate limiting.
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (!forwardedFor) {
    headers.set('x-forwarded-for', request.headers.get('x-real-ip') || '');
  }

  const method = request.method.toUpperCase();
  const hasBody = !['GET', 'HEAD'].includes(method);

  let upstream;
  try {
    upstream = await fetch(targetUrl, {
      method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: 'manual',
      cache: 'no-store',
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Upstream API unreachable', code: 'UPSTREAM_UNAVAILABLE' },
      { status: 502 }
    );
  }

  // Mirror the upstream response, including Set-Cookie headers.
  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.delete('content-encoding');
  responseHeaders.delete('content-length');
  responseHeaders.delete('transfer-encoding');

  return new NextResponse(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const PUT = proxy;
export const DELETE = proxy;
export const OPTIONS = proxy;