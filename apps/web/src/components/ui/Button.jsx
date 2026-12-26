/**
 * @file apps/web/src/components/ui/Button.jsx
 *
 * Reusable button — supports `primary`, `secondary`, `ghost`, `danger` variants.
 * Disabled / busy states show a subtle spinner inline (the only spinner use
 * inside buttons; screens use skeletons for content loading).
 */

'use client';

export function Button({
  children,
  variant = 'primary',
  type = 'button',
  disabled = false,
  loading = false,
  onClick,
  className = '',
  ...rest
}) {
  const styles = {
    primary: {
      backgroundColor: 'var(--color-accent)',
      color: '#fff',
      boxShadow: 'var(--shadow-glow-electric)',
    },
    secondary: {
      backgroundColor: 'var(--color-surface)',
      color: 'var(--color-text)',
      border: '1px solid var(--color-border)',
    },
    ghost: {
      backgroundColor: 'transparent',
      color: 'var(--color-text)',
    },
    danger: {
      backgroundColor: 'var(--color-danger)',
      color: '#fff',
    },
  }[variant];

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`w-full py-3 rounded-2xl font-heading font-bold uppercase tracking-wider transition-opacity ${className}`}
      style={{
        ...styles,
        opacity: disabled || loading ? 0.6 : 1,
        cursor: disabled || loading ? 'not-allowed' : 'pointer',
      }}
      {...rest}
    >
      {loading ? (
        <span className="inline-flex items-center justify-center gap-2">
          <span
            className="w-4 h-4 rounded-full border-2 border-t-transparent animate-spin"
            style={{ borderColor: '#fff', borderTopColor: 'transparent' }}
          />
          …
        </span>
      ) : (
        children
      )}
    </button>
  );
}