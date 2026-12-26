/**
 * @file apps/web/src/components/ui/EmptyState.jsx
 *
 * Empty-state block — when a list has no items. Shows a title and optional
 * hint + optional primary action.
 */

export function EmptyState({ title, hint, action }) {
  return (
    <div className="text-center py-12 px-6">
      <p
        className="text-sm font-semibold"
        style={{ color: 'var(--color-text-muted)' }}
      >
        {title}
      </p>
      {hint ? (
        <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
          {hint}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}