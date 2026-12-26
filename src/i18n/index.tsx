// Belluh speaks the language of where you live and feels local there: the words, the sample couple's names, the
// stories, the apps you text on, how dates and times are written. In the app it's detected from the browser (language
// first, then time zone), and on the public pages it's in the address (belluh.com/ja/). Anyone can switch in the footer,
// and the choice is remembered on this device.

import React, { createContext, startTransition, useContext, useEffect, useMemo, useState } from 'react';
import type { Dict } from './en';
import { detect, localeTag, fill, localeFor, ownOf, pathIn, splitPath, wordsId, LANGS, OWN_LOCALES, OWN_PAGES, type Lang, type Country, type Locale, type Own } from './locale';
import { BRITISH, NAMES, placeHere, TEXTING } from './place';
import { loadOwn, ownTable } from './own';
import { dictOf, uiOf, loadWords } from './words';
import type { UiTable } from './ui';
import { canStore } from '../lib/consent';

export { LANGS, detect, localeTag, fill } from './locale';
export { localQuestion } from './daily';
export type { Lang, Country, Own } from './locale';

interface I18n {
  lang: Lang; country: Country; tag: string; d: Dict; textApps: string;
  f: (s: string, vars?: Record<string, string | number>) => string;
  date: (d: Date, o: Intl.DateTimeFormatOptions) => string;
  num: (n: number) => string;
  setLang: (l: Lang) => void;
  /** A public page's address in the language being read: at('/about') is /ja/about on a Japanese page */
  at: (page: string) => string;
  /** The country they're in, as ISO writes it, for what belongs to a place and not to a language (src/i18n/place.ts) */ place: string;
  /** Their own language, when only the word of the day is played in it (src/i18n/own) */ mine: Own | null;
  /** The same, where it's being used: on its own pages, and inside the game (InOwn) */ own: Own | null;
}
const Ctx = createContext<I18n | null>(null);
const STORE = 'belluh_lang';

const spoken = (): readonly string[] => { try { return navigator.languages?.length ? navigator.languages : [navigator.language]; } catch { return ['en-US']; } };
function browser(): { lang: Lang; country: Country } {
  let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''; } catch { /* defaults */ }
  const found = detect(spoken(), tz), place = placeHere(); return found.country === 'OTHER' && place && BRITISH.has(place) ? { ...found, country: found.lang === 'en' ? 'GB' : found.country } : found;
}
/** Whose page it is until the reader's own country is known: Germany's in German, the Netherlands' in Dutch */
const HOME: Record<string, string> = { ja: 'JP', ko: 'KR', zh: 'CN', fr: 'FR', it: 'IT', de: 'DE', es: 'ES', 'es-MX': 'MX', pt: 'BR', 'pt-PT': 'PT', nl: 'NL', tr: 'TR', pl: 'PL', id: 'ID', ms: 'MY', vi: 'VN', th: 'TH', ar: 'AE', he: 'IL', sv: 'SE', nb: 'NO', da: 'DK', ro: 'RO', hi: 'IN', bn: 'BD', 'zh-TW': 'TW', 'zh-HK': 'HK' };
const homeOf = (l: { lang: Lang; country: Country; own?: Own }): string => HOME[l.own ?? wordsId(l.lang, l.country)] ?? 'US';
/** How a day and a number are written in one of the game's own languages: our calendar and our digits, wherever theirs would be another one */
const ownTag = (own: Own, place: string): string => { const base = own.split('-')[0]; return /^zh/.test(own) ? own : `${base}-${place}${base === 'ar' || base === 'bn' ? '-u-ca-gregory-nu-latn' : ''}`; };
/** Read from right to left */
export const isRtl = (own: Own | null): boolean => own === 'ar' || own === 'he';
/** For what's drawn outside the page it belongs to */
export const spokenIn = (own: Own | null): { lang?: string; dir?: 'rtl' | 'ltr' } => (own ? { lang: own, dir: isRtl(own) ? 'rtl' : 'ltr' } : {});
/** Who's reading: the language they chose here before, or their browser's, and their country */
export function reader(): { lang: Lang; country: Country; mine: Own | null } {
  const found = browser();
  try { const saved = localStorage.getItem(STORE) as Lang | null; if (saved && LANGS.some(l => l.id === saved)) return { ...found, lang: saved, mine: null }; } catch { /* storage off */ }
  return { ...found, mine: ownOf(spoken()) };
}
/** The page of the game somebody should be on when they come to it from the rest of the site: their own language's, if it's played in it */
export const playPage = (page: string): string | null => { if (!OWN_PAGES.includes(page.split('#')[0])) return null; const { mine } = reader(), l = mine && OWN_LOCALES.find(x => x.own === mine); return l ? pathIn(page.split('#')[0], l) + (page.includes('#') ? `#${page.split('#')[1]}` : '') : null; };
const remember = (l: Lang) => { if (canStore('preferences')) { try { localStorage.setItem(STORE, l); } catch { /* storage off */ } } };

/** Two people from there, in English. (Every other language has its own two in its dictionary.) */
const localNames = (d: Dict, lang: Lang, place: string): Dict => { const n = lang === 'en' ? NAMES[place] : undefined; return n ? Object.create(d, { common: { enumerable: true, value: { ...d.common, me: n[0], partner: n[1] } } }) as Dict : d; };

/** `locale`: a public page, whose address says the language. Without it (the app), the reader's own. */
export const I18nProvider: React.FC<{ children: React.ReactNode; locale?: Locale }> = ({ children, locale }) => {
  const [{ lang, country, mine }, setState] = useState<{ lang: Lang; country: Country; mine: Own | null }>(() => (locale ? { lang: locale.lang, country: locale.country, mine: locale.own ?? null } : reader()));
  const [place, setPlace] = useState<string>(() => (locale ? homeOf(locale) : placeHere() ?? homeOf({ lang, country })));
  // A public page is first drawn for the country it was written for, exactly as its HTML arrived; the reader's own
  // country (spelling, date formats, the apps they text on) follows once it's on screen
  useEffect(() => {
    if (!locale) return;
    const here = browser().country, at = placeHere(); if (at && at !== homeOf(locale)) startTransition(() => setPlace(at));
    if (here !== locale.country && here !== 'OTHER' && wordsId(locale.lang, here) === wordsId(locale.lang, locale.country)) startTransition(() => setState(s => ({ ...s, lang: locale.lang, country: here })));
  }, [locale]);
  const value = useMemo<I18n>(() => {
    const own = locale?.own ?? null, tag = own ? ownTag(own, place) : localeTag(lang, country); let d: Dict | undefined;
    return {
      lang, country, tag, place, mine, own,
      // Read when something asks for it: a page of the game in Dutch needs none of the site's English
      get d() { return (d ??= localNames(dictOf(lang, country), lang, place)); },
      get textApps() { return lang === 'en' ? TEXTING[place] ?? this.d.textApps : this.d.textApps; },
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
        void loadWords(l, country).then(() => setState(s => ({ ...s, lang: l, mine: null }))).catch(() => { /* offline: the language stays */ });
      },
    };
  }, [lang, country, locale, place, mine]);
  useEffect(() => {
    // And which way it's read: whoever goes on from the Arabic page into Belluh goes on in English
    try { const h = document.documentElement; h.lang = value.tag.replace(/-u-.*$/, ''); if (isRtl(value.own)) h.dir = 'rtl'; else h.removeAttribute('dir'); } catch { /* no document */ }
    // Tell Bella, so the reminders and nudges she sends on her own come in this language too
    if (!locale) import('../services/belluhAgent').then(m => m.belluhAgent.saveLanguage()).catch(() => {});
  }, [value.tag, locale]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

/** The same words with two other people in them: whoever put their names on the page (src/lib/two.ts) */
export const WithNames: React.FC<{ two: { me: string; them: string } | null; children: React.ReactNode }> = ({ two, children }) => {
  const v = useContext(Ctx);
  // Laid over the words, never copied from them: reading `d.app` to copy it would send for the signed-in app's
  const named = useMemo(() => (v && two ? { ...v, textApps: v.textApps, d: Object.create(v.d, { common: { enumerable: true, value: { ...v.d.common, me: two.me, partner: two.them } } }) as Dict } : v), [v, two]);
  return <Ctx.Provider value={named}>{children}</Ctx.Provider>;
};

/** The words and formats for where the reader lives. Works without a provider too (English, US), e.g. in tests. */
export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (v) return v;
  const d = dictOf('en', 'US');
  return { lang: 'en', country: 'US', place: 'US', mine: null, own: null, tag: 'en-US', d, textApps: d.textApps, f: fill, date: (x, o) => x.toLocaleDateString('en-US', o), num: n => n.toLocaleString('en-US'), setLang: () => {}, at: p => p };
}

/** A part of the app's own strings (src/i18n/ui/*.ts) in the reader's language and their country's way of writing it. */
export function useUi<T>(table: UiTable<T>): T {
  const { lang, country, own } = useI18n();
  return useMemo(() => (own && ownTable(table, own)) || uiOf(table, lang, country), [table, lang, country, own]);
}
/** The game, in the language of whoever plays it, though everything around it is in English. Nothing changes for whoever reads one of the site's own. */
export const InOwn: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const v = useContext(Ctx), id = v && !v.own ? v.mine : null, [ready, setReady] = useState<Own | null>(null);
  useEffect(() => { if (!id) return; let off = false; void loadOwn(id).then(() => { if (!off) setReady(id); }).catch(() => {}); return () => { off = true; }; }, [id]);
  const inside = useMemo<I18n | null>(() => {
    if (!v || !id || ready !== id) return v; const tag = ownTag(id, v.place);
    return { ...v, d: v.d, textApps: v.textApps, own: id, tag, date: (x, o) => { try { return x.toLocaleDateString(tag, o); } catch { return v.date(x, o); } }, num: n => { try { return n.toLocaleString(tag); } catch { return String(n); } } };
  }, [v, id, ready]);
  // While it has the screen, the screen is in that language: which faces are used and how lines break hang on it (src/styles.css)
  useEffect(() => { if (!id || ready !== id) return; const h = document.documentElement, was = h.lang; h.lang = id; return () => { h.lang = was; }; }, [id, ready]);
  if (id && ready !== id) return null;
  return id ? <Ctx.Provider value={inside}><div className="contents" lang={id} dir={isRtl(id) ? 'rtl' : 'ltr'}>{children}</div></Ctx.Provider> : <>{children}</>;
};
export type { UiTable };
