/**
 * @file apps/web/src/components/ui/Icon.jsx
 *
 * Thin wrapper around lucide-react icons — gives us a consistent `size`
 * default and `className`. Screens can also import lucide directly.
 */

import { Circle } from 'lucide-react';

export function Icon({ icon: IconComponent, size = 18, className = '' }) {
  const Comp = IconComponent || Circle;
  return <Comp size={size} className={className} />;
}