/**
 * @file apps/web/src/components/transaction/CategoryGrid.jsx
 *
 * Category picker grid — renders 4-column grid of category tiles.
 * Icons resolved from category.icon (lucide name); label from category.label.
 */

'use client';

import * as Icons from 'lucide-react';

/**
 * Resolve a lucide icon component by its PascalCase name, or fall back to Circle.
 */
function resolveIcon(name) {
  if (!name) return Icons.Circle;
  // Map kebab-case ("heart-pulse") → PascalCase ("HeartPulse")
  const pascal = name
    .split('-')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');
  return Icons[pascal] || Icons.Circle;
}

export function CategoryGrid({ categories, selectedId, onSelect }) {
  return (
    <div className="grid grid-cols-4 gap-2.5">
      {categories.map((cat) => {
        const Icon = resolveIcon(cat.icon);
        const active = selectedId === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelect(cat.id)}
            className="flex flex-col items-center justify-center p-2.5 rounded-2xl border transition-all"
            style={{
              backgroundColor: active ? 'color-mix(in srgb, var(--color-accent) 20%, transparent)' : 'var(--color-surface)',
              borderColor: active ? 'var(--color-accent)' : 'var(--color-border)',
              color: active ? 'var(--color-text-strong)' : 'var(--color-text-muted)',
            }}
          >
            <Icon className="w-5 h-5 mb-1" style={{ color: cat.color || 'var(--color-text-muted)' }} />
            <span className="text-[10px] font-semibold truncate w-full text-center">
              {cat.label.split(' ')[0]}
            </span>
          </button>
        );
      })}
    </div>
  );
}