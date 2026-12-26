/**
 * @file apps/web/src/components/ui/AmountInput.jsx
 *
 * Large numeric input for ETB amounts. Shows currency prefix, uses 2 decimals.
 * Currency comes from `appConfig.currency` (config-driven, never hardcoded).
 */

'use client';

import { appConfig } from '@babi/shared/config';

export function AmountInput({ value, onChange, label, autoFocus = false }) {
  return (
    <div
      className="rounded-2xl p-4"
      style={{
        backgroundColor: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
      }}
    >
      {label ? (
        <span
          className="block text-[10px] uppercase tracking-wider font-semibold mb-1"
          style={{ color: 'var(--color-text-muted)' }}
        >
          {label}
        </span>
      ) : null}
      <div className="flex items-baseline gap-2">
        <span
          className="font-heading font-bold text-2xl"
          style={{ color: 'var(--color-accent)' }}
        >
          {appConfig.currency}
        </span>
        <input
          type="number"
          step="0.01"
          inputMode="decimal"
          placeholder="0.00"
          value={value}
          onChange={onChange}
          autoFocus={autoFocus}
          className="w-full bg-transparent font-heading font-bold text-3xl outline-none numeral"
          style={{ color: 'var(--color-text-strong)' }}
        />
      </div>
    </div>
  );
}