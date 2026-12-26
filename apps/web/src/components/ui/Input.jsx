/**
 * @file apps/web/src/components/ui/Input.jsx
 *
 * Text input with optional label and error message. Uses semantic tokens so
 * dark/light themes work automatically. Uses `inputMode` for mobile keyboards.
 */

'use client';

export function Input({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  inputMode,
  error,
  className = '',
  ...rest
}) {
  return (
    <label className={`block ${className}`}>
      {label ? (
        <span
          className="block text-[11px] uppercase tracking-wider font-semibold mb-1.5"
          style={{ color: 'var(--color-text-muted)' }}
        >
          {label}
        </span>
      ) : null}
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        inputMode={inputMode}
        className="w-full px-4 py-3 rounded-2xl outline-none text-sm"
        style={{
          backgroundColor: 'var(--color-surface)',
          border: `1px solid ${error ? 'var(--color-danger)' : 'var(--color-border)'}`,
          color: 'var(--color-text-strong)',
        }}
        {...rest}
      />
      {error ? (
        <span className="block mt-1 text-[11px]" style={{ color: 'var(--color-danger)' }}>
          {error}
        </span>
      ) : null}
    </label>
  );
}