import { en } from './en';
import { ur } from './ur';

export type Lang = 'en' | 'ur';
export type Copy = typeof en;

export const dictionaries: Record<Lang, Copy> = { en, ur };
export const LANGS: Lang[] = ['en', 'ur'];
export const LANG_COOKIE = 'sc_lang';
export const DEFAULT_LANG: Lang = 'en';
export const LANG_SWITCH_LABEL: Record<Lang, string> = { en: 'اردو', ur: 'English' };
export const LANG_NAME: Record<Lang, string> = { en: 'English', ur: 'اردو' };

export function normalizeLang(value: unknown): Lang {
  return value === 'ur' ? 'ur' : 'en';
}

export function isRtl(lang: Lang): boolean {
  return lang === 'ur';
}

export function htmlLang(lang: Lang): string {
  return lang === 'ur' ? 'ur-PK' : 'en-PK';
}

export function localeFor(lang: Lang): string {
  return lang === 'ur' ? 'ur-PK' : 'en-PK';
}

export const dirProps = (lang: Lang) => ({ dir: isRtl(lang) ? ('rtl' as const) : ('ltr' as const) });