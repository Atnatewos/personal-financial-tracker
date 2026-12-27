/**
 * @file apps/web/src/app/loading.jsx
 *
 * Route-level loading UI. Rendered by Next.js during route-level code-split
 * waits — never blocks the parent layout. Uses a slim top progress bar so the
 * app shell (sidebar, header, bottom nav) stays mounted and stable.
 *
 * Content-level loading is handled per-screen by skeletons inside the client
 * components, backed by the query cache.
 */

export default function Loading() {
  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-[120] h-0.5 overflow-hidden"
      style={{ backgroundColor: 'transparent' }}
    >
      <div
        className="h-full w-1/3 animate-loading-bar"
        style={{
          background: 'linear-gradient(90deg, transparent, var(--color-accent), transparent)',
        }}
      />
    </div>
  );
}