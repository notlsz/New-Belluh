// Where the words come from. This is the plain version, used in development, in tests and when the public pages are
// written out at build time: every language is at hand. The site's own build swaps in words.packs.ts, which downloads
// only the reader's language, one part of the site at a time (scripts/words.mjs).
export { dictFor as dictOf } from './core';
export { pickUi as uiOf } from './ui';

/** Downloads a language's words before they're needed. Nothing to do here: they're all in the bundle. */
export const loadWords = async (_lang: string, _country: string, _groups?: string[]): Promise<void> => {};
