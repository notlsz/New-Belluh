// Belluh speaks the language of where you live and feels local there: the words, the sample couple's names, the
// stories, the apps you text on, how dates and times are written. In the app it's detected from the browser (language
// first, then time zone), and on the public pages it's in the address (belluh.com/ja/). Anyone can switch in the footer,
// and the choice is remembered on this device.

import React, { createContext, startTransition, useContext, useEffect, useMemo, useState } from 'react';
import type { Dict } from './en';
import { detect, localeTag, fill, localeFor, pathIn, splitPath, wordsId, LANGS, TEXT_APPS, type Lang, type Country, type Locale } from './locale';
import { dictOf, uiOf, loadWords } from './words';
import type { UiTable } from './ui';
import { canStore } from '../lib/consent';

export { LANGS, detect, localeTag, fill } from './locale';
export { localQuestion } from './daily';
export type { Lang, Country } from './locale';

interface I18n {
  lang: Lang; country: Country; tag: string; d: Dict; textApps: string;
  f: (s: string, vars?: Record<string, string | number>) => string;
  date: (d: Date, o: Intl.DateTimeFormatOptions) => string;
  num: (n: number) => string;
  setLang: (l: Lang) => void;
  /** A public page's address in the language being read: at('/about') is /ja/about on a Japanese page */
  at: (page: string) => string;
}
const Ctx = createContext<I18n | null>(null);
const STORE = 'belluh_lang';

function browser(): { lang: Lang; country: Country } {
  let langs: readonly string[] = ['en-US'], tz = '';
  try { langs = navigator.languages?.length ? navigator.languages : [navigator.language]; tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''; } catch { /* defaults */ }
  return detect(langs, tz);
}
/** Who's reading: the language they chose here before, or their browser's, and their country */
export function reader(): { lang: Lang; country: Country } {
  const found = browser();
  try { const saved = localStorage.getItem(STORE) as Lang | null; if (saved && LANGS.some(l => l.id === saved)) return { ...found, lang: saved }; } catch { /* storage off */ }
  return found;
}
const remember = (l: Lang) => { if (canStore('preferences')) { try { localStorage.setItem(STORE, l); } catch { /* storage off */ } } };

/** `locale`: a public page, whose address says the language. Without it (the app), the reader's own. */
export const I18nProvider: React.FC<{ children: React.ReactNode; locale?: Locale }> = ({ children, locale }) => {
  const [{ lang, country }, setState] = useState<{ lang: Lang; country: Country }>(() => (locale ? { lang: locale.lang, country: locale.country } : reader()));
  // A public page is first drawn for the country it was written for, exactly as its HTML arrived; the reader's own
  // country (spelling, date formats, the apps they text on) follows once it's on screen
  useEffect(() => {
    if (!locale) return;
    const here = browser().country;
    if (here !== locale.country && here !== 'OTHER' && wordsId(locale.lang, here) === wordsId(locale.lang, locale.country)) startTransition(() => setState({ lang: locale.lang, country: here }));
  }, [locale]);
  const value = useMemo<I18n>(() => {
    const d = dictOf(lang, country);
    const tag = localeTag(lang, country);
    return {
      lang, country, tag, d,
      textApps: lang === 'en' ? TEXT_APPS[country] ?? d.textApps : d.textApps,
      f: fill,
      date: (x, o) => { try { return x.toLocaleDateString(tag, o); } catch { return x.toLocaleDateString('en-US', o); } },
      num: n => { try { return n.toLocaleString(tag); } catch { return String(n); } },
      at: page => (locale ? pathIn(page, locale) : page),
      // Remembered on this device only if they allow preference storage (Privacy choices)
      setLang: l => {
        remember(l);
        if (locale) {
          // The page in that language has its own address. "?lang" tells it the choice was made on purpose.
          const to = pathIn(splitPath(window.location.pathname).page, localeFor(l, browser().country));
          window.location.assign(`${to}?lang=${l}`);
          return;
        }
        void loadWords(l, country).then(() => setState(s => ({ ...s, lang: l }))).catch(() => { /* offline: the language stays */ });
      },
    };
  }, [lang, country, locale]);
  useEffect(() => {
    try { document.documentElement.lang = value.tag; } catch { /* no document */ }
    // Tell Bella, so the reminders and nudges she sends on her own come in this language too
    if (!locale) import('../services/belluhAgent').then(m => m.belluhAgent.saveLanguage()).catch(() => {});
  }, [value.tag, locale]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

/** The same words with two other people in them: whoever put their names on the page (src/lib/two.ts) */
export const WithNames: React.FC<{ two: { me: string; them: string } | null; children: React.ReactNode }> = ({ two, children }) => {
  const v = useContext(Ctx);
  // Laid over the words, never copied from them: reading `d.app` to copy it would send for the signed-in app's
  const named = useMemo(() => (v && two ? { ...v, d: Object.create(v.d, { common: { enumerable: true, value: { ...v.d.common, me: two.me, partner: two.them } } }) as Dict } : v), [v, two]);
  return <Ctx.Provider value={named}>{children}</Ctx.Provider>;
};

/** The words and formats for where the reader lives. Works without a provider too (English, US), e.g. in tests. */
export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (v) return v;
  const d = dictOf('en', 'US');
  return { lang: 'en', country: 'US', tag: 'en-US', d, textApps: d.textApps, f: fill, date: (x, o) => x.toLocaleDateString('en-US', o), num: n => n.toLocaleString('en-US'), setLang: () => {}, at: p => p };
}

/** A part of the app's own strings (src/i18n/ui/*.ts) in the reader's language and their country's way of writing it. */
export function useUi<T>(table: UiTable<T>): T {
  const { lang, country } = useI18n();
  return useMemo(() => uiOf(table, lang, country), [table, lang, country]);
}
export type { UiTable };
