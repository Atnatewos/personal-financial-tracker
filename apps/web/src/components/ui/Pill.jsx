/**
 * @file apps/web/src/components/ui/Pill.jsx
 *
 * Small rounded tag / filter pill. Used by History filters and status badges.
 */

export function Pill({ children, active = false, onClick, className = '' }) {
  const Component = onClick ? 'button' : 'span';
  return (
    <Component
      onClick={onClick}
      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 border transition-colors ${className}`}
      style={{
        backgroundColor: active ? 'var(--color-accent)' : 'var(--color-surface)',
        color: active ? '#fff' : 'var(--color-text-muted)',
        borderColor: active ? 'var(--color-accent)' : 'var(--color-border)',
      }}
    >
      {children}
    </Component>
  );
}