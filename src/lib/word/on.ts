// A language's list, the way one country has it (docs/dont-say-it.md, "At home"): that country's own words come first, then as many of the language's as make sixty. The feast days
// of the country the language's own list is written for don't come along; the ones everybody keeps do. Pure.
import type { Entry, List } from './day.ts';

const EVERYBODY = ['12-31', '01-01', '02-14', '04-01', '12-24', '12-25'];
export interface Own { dated?: Record<string, Entry>; words: Entry[]; /** Words of the language nobody there would say */ without?: string[]; /** How they'd write what's left: no ß in Switzerland, no "refri" in Bogotá */ as?: [from: string, to: string][] }
export function on(base: List, { dated: own, words, without = [], as = [] }: Own): List {
  const low = (w: string) => w.toLocaleLowerCase(), have = new Set([...words.map(w => low(w[0])), ...without.map(low)]), here = (e: Entry): Entry => e.map(x => as.reduce((s, [a, b]) => s.split(a).join(b), x)) as Entry;
  const dated: Record<string, Entry> = {}; for (const d of EVERYBODY) if (base.dated[d]) dated[d] = here(base.dated[d]);
  return { dated: { ...dated, ...own }, words: [...words, ...base.words.filter(w => !have.has(low(w[0]))).map(here)].slice(0, 60) };
}
