/**
 * @file apps/web/src/components/transaction/WalletPicker.jsx
 *
 * Wallet selector — renders a row/grid of wallet chips.
 * Optionally shows a label + balance on each chip.
 */

'use client';

import { formatAmount } from '@babi/shared/formatters';

export function WalletPicker({
  wallets,
  selectedId,
  onSelect,
  columns = 3,
  accent = 'var(--color-accent)',
  showBalance = false,
}) {
  return (
    <div
      className="grid gap-2"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {wallets.map((w) => {
        const active = selectedId === w.id;
        return (
          <button
            key={w.id}
            type="button"
            onClick={() => onSelect(w.id)}
            className="py-2.5 px-2 rounded-xl border text-xs font-semibold truncate transition-all"
            style={{
              backgroundColor: active ? accent : 'var(--color-surface)',
              borderColor: active ? accent : 'var(--color-border)',
              color: active ? '#fff' : 'var(--color-text)',
            }}
          >
            <div className="truncate">{w.name}</div>
            {showBalance ? (
              <div className="text-[10px] opacity-70 truncate mt-0.5 numeral">
                {formatAmount(w.balance, { decimals: 0 })}
              </div>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}