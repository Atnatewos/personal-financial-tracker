/**
 * @file apps/web/src/components/ui/Tabs.jsx
 *
 * Segmented control for 2–3 options. Used by Add (expense/income/transfer)
 * and Debts (debts/equb). Driven by `items` + `value` + `onChange`.
 */

export function Tabs({ items, value, onChange }) {
  return (
    <div
      className="grid p-1 rounded-2xl border"
      style={{
        gridTemplateColumns: `repeat(${items.length}, 1fr)`,
        backgroundColor: 'var(--color-surface-2)',
        borderColor: 'var(--color-border)',
      }}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            onClick={() => onChange(item.value)}
            className="py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
            style={{
              backgroundColor: active ? 'var(--color-accent)' : 'transparent',
              color: active ? '#fff' : 'var(--color-text-muted)',
            }}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}