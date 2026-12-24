// Where the words come from. This is the plain version, used in development, in tests and when the public pages are
// written out at build time: every language is at hand. The site's own build swaps in words.packs.ts, which downloads
// only the reader's language, one part of the site at a time (scripts/words.mjs).
import { dictFor, type Country, type Lang } from './core';
import type { Dict } from './en';
import { pickUi, type UiTable } from './ui';

/** What's been read: each table, and 'app' for the signed-in part of the main dictionary. The build looks here after
 *  drawing a public page, and stops if the page needs words its visitor won't have yet (scripts/prerender.mjs). */
export const reads = new Set<unknown>();

export const uiOf = <T,>(table: UiTable<T>, lang: Lang, country: Country): T => { reads.add(table); return pickUi(table, lang, country); };
export function dictOf(lang: Lang, country: Country): Dict {
  const { app, ...front } = dictFor(lang, country);
  return Object.defineProperty(front, 'app', { enumerable: true, get: () => { reads.add('app'); return app; } }) as Dict;
}

/** Downloads a language's words before they're needed. Nothing to do here: they're all in the bundle. */
export const loadWords = async (_lang: string, _country: string, _groups?: string[]): Promise<void> => {};
