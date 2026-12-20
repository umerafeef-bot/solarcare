'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_LANG, LANG_COOKIE, dictionaries, htmlLang, isRtl, localeFor, normalizeLang, type Copy, type Lang } from '@/lib/i18n';

type LanguageValue = {
  lang: Lang;
  dir: 'ltr' | 'rtl';
  c: Copy;
  /** Alias kept for components that read `t`. */
  t: Copy;
  locale: string;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
};

const LanguageContext = createContext<LanguageValue | null>(null);

export function LanguageProvider({
  children,
  initialLang = DEFAULT_LANG,
}: {
  children: ReactNode;
  initialLang?: Lang | string;
}) {
  const [lang, setLangState] = useState<Lang>(normalizeLang(initialLang));

  useEffect(() => {
    applyDocumentLang(lang);
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    const normalized = normalizeLang(next);
    setLangState(normalized);
    applyDocumentLang(normalized);
    try {
      document.cookie = `${LANG_COOKIE}=${normalized}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    } catch {
      /* cookie writing can fail in private modes; the document still updates */
    }
  }, []);

  const value = useMemo<LanguageValue>(
    () => ({
      lang,
      dir: isRtl(lang) ? 'rtl' : 'ltr',
      t: dictionaries[lang],
      c: dictionaries[lang],
      locale: localeFor(lang),
      setLang,
      toggleLang: () => setLang(lang === 'en' ? 'ur' : 'en'),
    }),
    [lang, setLang],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

function applyDocumentLang(lang: Lang) {
  const html = document.documentElement;
  html.lang = htmlLang(lang);
  html.dir = isRtl(lang) ? 'rtl' : 'ltr';
}

export function useI18n(): LanguageValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useI18n must be used inside LanguageProvider');
  return ctx;
}