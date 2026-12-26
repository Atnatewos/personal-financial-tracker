/**
 * @file apps/web/src/contexts/I18nContext.jsx
 *
 * i18n context — language state persisted under `appConfig.storageKeys.lang`.
 */

'use client';

import { createContext, useEffect, useState, useCallback, useMemo } from 'react';
import { appConfig } from '@babi/shared/config';
import { getDictionary, SUPPORTED_LANGS, FALLBACK_LANG } from '@babi/shared/i18n';

export const I18nContext = createContext({
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
  t: (key) => key,
  dictionary: {},
});

const STORAGE_KEY = appConfig.storageKeys.lang;

function interpolate(template, vars) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, name) =>
    vars[name] !== undefined ? String(vars[name]) : `{${name}}`
  );
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(FALLBACK_LANG);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored && SUPPORTED_LANGS.includes(stored)) {
        setLangState(stored);
      }
    } catch {
      // ignore
    }
  }, []);

  const dictionary = useMemo(() => getDictionary(lang), [lang]);

  const t = useCallback(
    (key, vars) => {
      const value = dictionary[key];
      if (typeof value === 'string') return interpolate(value, vars);
      return key;
    },
    [dictionary]
  );

  const setLang = useCallback((next) => {
    if (!SUPPORTED_LANGS.includes(next)) return;
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
    document.documentElement.setAttribute('lang', next);
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'am' : 'en');
  }, [lang, setLang]);

  const value = useMemo(
    () => ({ lang, setLang, toggleLang, t, dictionary }),
    [lang, setLang, toggleLang, t, dictionary]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}