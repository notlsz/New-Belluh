// The words as the browser gets them: one small file per language and part of the site, instead of all eleven versions
// of everything (that was 1.1 MB of script before anyone saw a page). The build writes the files from the same tables
// (scripts/words.mjs), already filled in from English and with each country's own way of writing, and every table in
// src/i18n/ui is only its name here. A screen whose words aren't here yet waits for them the way it waits for its code
// (React's Suspense), so no screen can show without its words and none has to remember to ask.
import { GROUP_OF, PACKS } from 'virtual:belluh-words';
import type { Dict } from './en';
import type { UiTable } from './ui';
import { isCommonwealth, respell, wordsId, type Country, type Lang } from './locale';

type Pack = { dict?: Record<string, unknown>; ui: Record<string, unknown> };
const have = new Map<string, Pack>();
const coming = new Map<string, Promise<void>>();
const failed = new Map<string, number>();
const inUse = new Set<string>();

function load(group: string, id: string): Promise<void> {
  const key = `${group}/${id}`;
  let p = coming.get(key);
  if (!p) {
    p = PACKS[group][id]().then(m => { have.set(key, m.default as Pack); }).catch(e => {
      coming.delete(key);
      failed.set(key, (failed.get(key) ?? 0) + 1);
      throw e;
    });
    coming.set(key, p);
  }
  return p;
}

/** Downloads a language's words before they're needed: the parts asked for, or every part this visit has used so far */
export async function loadWords(lang: Lang, country: Country, groups: string[] = [...inUse]): Promise<void> {
  groups.forEach(g => inUse.add(g));
  const id = wordsId(lang, country);
  await Promise.all(groups.filter(g => !have.has(`${g}/${id}`)).map(g => load(g, id)));
}

function need(group: string, lang: Lang, country: Country): Pack {
  inUse.add(group);
  const id = wordsId(lang, country), pack = have.get(`${group}/${id}`);
  if (pack) return pack;
  // Two tries, then the screen's own error message with its Reload button, never an endless wait
  if ((failed.get(`${group}/${id}`) ?? 0) > 1) throw new Error(`words ${group}/${id} did not load`);
  throw load(group, id).catch(() => {});
}

/** One table's words. `table` is its name in this build. */
export const uiOf = <T,>(table: UiTable<T>, lang: Lang, country: Country): T => {
  const name = table as unknown as string;
  return need(GROUP_OF[name], lang, country).ui[name] as T;
};

/** The main dictionary: the public pages' part right away, the signed-in app's part when something reads it */
export function dictOf(lang: Lang, country: Country): Dict {
  const spelled = <X,>(x: X): X => (isCommonwealth(lang, country) ? respell(x) : x);
  const d = { ...spelled(need('front', lang, country).dict) } as Record<string, unknown>;
  let app: unknown;
  Object.defineProperty(d, 'app', { enumerable: true, get: () => (app ??= spelled(need('app', lang, country).dict)) });
  return d as unknown as Dict;
}
