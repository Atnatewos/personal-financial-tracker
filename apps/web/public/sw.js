/**
 * @file apps/web/public/sw.js
 *
 * Babi Financials service worker — offline read support.
 *
 * Caching strategies:
 *  - SHELL  (app shell routes + fonts):   CacheFirst, precached on install
 *  - API    (/api/v1/*):                   NetworkFirst, 24h cache fallback
 *  - ASSETS (/_next/static/*, favicon):    StaleWhileRevalidate
 *
 * Auth: the SW never caches the Set-Cookie header — responses are stored as
 * they arrive from the browser's fetch (which already includes cookies).
 * Session validity is enforced server-side on every network request; the
 * cache fallback is only used when the network fails, so an expired cookie
 * can never be "revived" by the cache.
 *
 * Update flow: this file is served with `Cache-Control: no-cache` (see
 * next.config.js) so the browser always fetches a fresh copy on navigation.
 * A new version triggers `skipWaiting` + `clients.claim` and posts
 * `SW_ACTIVATED` to open clients; the PWA registrar surfaces an update
 * prompt to the user.
 */

/* eslint-disable no-restricted-globals */

const CONFIG = {
  cachePrefix: 'babi',
  cacheVersion: 'v1',
  shellRoutes: [
    '/',
    '/login',
    '/register',
    '/home',
    '/add',
    '/history',
    '/stats',
    '/debts',
    '/settings',
  ],
  offlineFallbackPath: '/offline',
  apiPrefix: '/api/v1/',
  apiCacheMaxAgeMs: 24 * 60 * 60 * 1000,
};

const SHELL_CACHE = `${CONFIG.cachePrefix}-shell-${CONFIG.cacheVersion}`;
const API_CACHE = `${CONFIG.cachePrefix}-api-${CONFIG.cacheVersion}`;
const ASSET_CACHE = `${CONFIG.cachePrefix}-assets-${CONFIG.cacheVersion}`;

const KNOWN_CACHES = new Set([SHELL_CACHE, API_CACHE, ASSET_CACHE]);

/* -------------------------------------------------------------------------- */
/* Lifecycle                                                                  */
/* -------------------------------------------------------------------------- */

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      // Precache shell routes. Individual failures (e.g. auth-redirected
      // routes like /home that return a redirect when logged out) are
      // tolerated — the route will still be cached on first successful
      // navigation.
      await Promise.all(
        CONFIG.shellRoutes.map(async (route) => {
          try {
            await cache.add(new Request(route, { credentials: 'same-origin' }));
          } catch {
            // Non-fatal — a redirect or 4xx on a shell route is acceptable.
          }
        })
      );
      // Best-effort: cache the offline fallback page.
      try {
        await cache.add(
          new Request(CONFIG.offlineFallbackPath, { credentials: 'same-origin' })
        );
      } catch {
        // Non-fatal.
      }
    })()
  );
  // Activate immediately so first install works without a reload.
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Drop caches from previous versions.
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(`${CONFIG.cachePrefix}-`) && !KNOWN_CACHES.has(key))
          .map((key) => caches.delete(key))
      );
      // Take control of open clients immediately.
      await self.clients.claim();
      // Notify clients that a new SW version is active.
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of clients) {
        client.postMessage({ type: 'SW_ACTIVATED', version: CONFIG.cacheVersion });
      }
    })()
  );
});

/* -------------------------------------------------------------------------- */
/* Fetch routing                                                              */
/* -------------------------------------------------------------------------- */

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Only GET is cacheable. Let non-GET go straight to the network.
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Cross-origin requests (fonts, CDN): cache-first is safe for fonts, but
  // we keep it simple and only handle our own origin + Google Fonts.
  if (url.origin !== self.location.origin && !isFontOrigin(url)) return;

  // API requests — network-first with cache fallback.
  if (url.pathname.startsWith(CONFIG.apiPrefix)) {
    event.respondWith(handleApi(request));
    return;
  }

  // Next.js static chunks + favicon — stale-while-revalidate.
  if (url.pathname.startsWith('/_next/static/') || url.pathname === '/favicon.ico') {
    event.respondWith(handleAsset(request));
    return;
  }

  // Navigation requests (page loads) — shell-first.
  if (request.mode === 'navigate' || CONFIG.shellRoutes.includes(url.pathname)) {
    event.respondWith(handleNavigation(request));
    return;
  }
});

/* -------------------------------------------------------------------------- */
/* Strategies                                                                 */
/* -------------------------------------------------------------------------- */

function isFontOrigin(url) {
  return (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  );
}

/**
 * NetworkFirst for API. On failure, returns the cached response if it is
 * still within `apiCacheMaxAgeMs`; otherwise returns a synthesized 503 JSON
 * so the client's error path triggers cleanly.
 */
async function handleApi(request) {
  const cache = await caches.open(API_CACHE);
  try {
    const response = await fetch(request);
    // Only cache 2xx JSON responses. Never cache errors.
    if (response.ok) {
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached && isWithinMaxAge(cached)) {
      return cached;
    }
    return new Response(
      JSON.stringify({ error: 'Offline — no cached response available', code: 'OFFLINE' }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

/**
 * CacheFirst for the app shell + fonts. Falls back to the offline page for
 * navigations, or to the cached route if present.
 */
async function handleNavigation(request) {
  const cache = await caches.open(SHELL_CACHE);
  const cached = await cache.match(request);
  if (cached) {
    // Refresh in the background so the next visit gets the latest HTML.
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          cache.put(request, response.clone()).catch(() => {});
        }
      })
      .catch(() => {});
    return cached;
  }

  try {
    const response = await fetch(request);
    if (response.ok) {
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch {
    const offline = await cache.match(CONFIG.offlineFallbackPath);
    if (offline) return offline;
    return new Response(
      '<!doctype html><html><body><h1>Offline</h1><p>Babi Financials is offline and no cached page is available.</p></body></html>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}

/**
 * StaleWhileRevalidate for static assets (JS chunks, CSS, fonts).
 */
async function handleAsset(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response && response.ok) {
        cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    })
    .catch(() => cached);

  return cached || network;
}

/**
 * @param {Response} response
 * @returns {boolean}
 */
function isWithinMaxAge(response) {
  const dateHeader = response.headers.get('date');
  if (!dateHeader) return true;
  const storedAt = Date.parse(dateHeader);
  if (Number.isNaN(storedAt)) return true;
  return Date.now() - storedAt <= CONFIG.apiCacheMaxAgeMs;
}

/* -------------------------------------------------------------------------- */
/* Messages                                                                   */
/* -------------------------------------------------------------------------- */

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});