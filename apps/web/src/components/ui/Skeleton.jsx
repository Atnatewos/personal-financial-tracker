/**
 * @file apps/web/src/components/ui/Skeleton.jsx
 *
 * Skeleton placeholder — used while data loads. Every screen should prefer
 * skeletons over spinners. `pulse` animation, semantic surface colors.
 */

export function Skeleton({ className = '', style }) {
  return (
    <div
      className={`rounded-xl animate-pulse ${className}`}
      style={{
        backgroundColor: 'var(--color-surface-2)',
        ...style,
      }}
    />
  );
}

/**
 * Convenience skeletons for common list / card shapes.
 * These give screens a one-line way to render a consistent loading state.
 */

export function SkeletonRow() {
  return (
    <div
      className="flex items-center gap-3 p-3.5 rounded-2xl border"
      style={{
        backgroundColor: 'var(--color-surface)',
        borderColor: 'var(--color-border)',
      }}
    >
      <Skeleton className="w-10 h-10 shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-2 w-1/3" />
      </div>
      <Skeleton className="h-4 w-16" />
    </div>
  );
}

export function SkeletonCard({ lines = 3 }) {
  return (
    <div
      className="p-5 rounded-2xl border space-y-3"
      style={{
        backgroundColor: 'var(--color-surface)',
        borderColor: 'var(--color-border)',
      }}
    >
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className="h-4 w-full" />
      ))}
    </div>
  );
}