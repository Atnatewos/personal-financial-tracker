/**
 * @file apps/web/src/components/ui/Card.jsx
 *
 * Surface card — wraps the semantic card tokens. Screens should compose their
 * own card bodies on top of this rather than re-defining backgrounds/borders.
 */

export function Card({ children, className = '', as: Component = 'div' }) {
  return (
    <Component className={`surface-card p-4 ${className}`}>{children}</Component>
  );
}