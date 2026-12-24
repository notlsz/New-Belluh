// Belluh's language logic, without React, so it's unit-tested in Node: which words for which reader. Who the reader is
// and how their dates are written is in locale.ts, which carries no words.
import en, { type Dict } from './en.ts';
import ja from './ja.ts';
import fr from './fr.ts';
import it from './it.ts';
import pt from './pt.ts';
import zh from './zh.ts';
import de from './de.ts';
import es from './es.ts';
import esMX from './esMX.ts';
import ptPT from './ptPT.ts';
import ko from './ko.ts';

import { isCommonwealth, respell, wordsId, type Lang, type Country } from './locale.ts';

export { LANGS, TEXT_APPS, detect, localeTag, fill, type Lang, type Country } from './locale.ts';
export { localQuestion } from './daily.ts';

const DICTS: Record<Lang, Dict> = { en, ja, fr, it, pt, zh, de, es, ko };
// The same language, written the way another country writes it: Mexico's Spanish, Portugal's Portuguese
const VARIANTS: Record<string, Dict> = { 'es-MX': esMX, 'pt-PT': ptPT };
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
/** A translation with anything it's missing filled from English, so a gap never shows a raw key. */
function merged(base: any, over: any): any {
  if (Array.isArray(base)) return Array.isArray(over) && over.length ? over : base;
  if (isObj(base)) { const out: any = {}; for (const k of Object.keys(base)) out[k] = merged(base[k], isObj(over) ? over[k] : undefined); return out; }
  return typeof over === 'string' && over.trim() ? over : base;
}
export function dictFor(lang: Lang, country: Country): Dict {
  let d: Dict = lang === 'en' ? en : merged(en, DICTS[lang]);
  const variant = VARIANTS[wordsId(lang, country)];
  if (variant) d = merged(d, variant);
  if (isCommonwealth(lang, country)) d = respell(d);
  return d;
}
