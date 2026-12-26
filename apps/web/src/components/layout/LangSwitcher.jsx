/**
 * @file apps/web/src/components/layout/LangSwitcher.jsx
 *
 * Language switcher — toggles between `en` and `am` via I18nContext.
 * Shows the language the user will switch *to* (matching the reference UX).
 */

'use client';

import { useI18n } from '@/hooks/useI18n';

export function LangSwitcher({ className = '' }) {
  const { lang, toggleLang } = useI18n();
  const isEnglish = lang === 'en';
  return (
    <button
      type="button"
      onClick={toggleLang}
      aria-label={isEnglish ? 'Switch to Amharic' : 'Switch to English'}
      className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-colors ${className}`}
      style={{
        backgroundColor: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        color: 'var(--color-text)',
      }}
    >
      {isEnglish ? 'አማርኛ' : 'ENG'}
    </button>
  );
}