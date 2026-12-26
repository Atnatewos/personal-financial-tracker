/**
 * Route-level loading UI.
 */

export default function Loading() {
  return (
    <div className="app-shell items-center justify-center p-6">
      <div
        className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
        style={{
          borderColor: 'var(--color-border)',
          borderTopColor: 'var(--color-accent)',
        }}
      />
    </div>
  );
}