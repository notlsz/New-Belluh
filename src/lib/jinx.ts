// Jinx (docs/jinx.md): the same five picks for both of them on the same day, sealed until both have played. One about food, one about what comes
// after, three about which of the two it is. Pure, so it's tested (tests/jinx.test.ts).
import { afters, eats, type After, type Eat } from './ask/quiz.ts';

export type JinxPick = 0 | 1;
export type JinxQ = { kind: 'eat'; two: [Eat, Eat] } | { kind: 'after'; two: [After, After] } | { kind: 'who'; n: number };
/** How many "who" questions there are in every language (src/i18n/ui/jinx.ts) */
export const WHO = 45, FIVE = 5;
/** What each of them may know about a day */
export interface JinxDay { mine: JinxPick[] | null; /** The other one has played */ played: boolean; /** Theirs, once both have */ theirs: JinxPick[] | null; /** Days in a row, both */ run: number; /** Who said "jinx" first, once it's open: the other one owes a kiss (docs/kiss.md) */ called: 'me' | 'them' | null }

const dayNo = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000), mod = (n: number, m: number) => ((n % m) + m) % m;
/** Every pair of a list once, in an order that jumps about, before any comes again */
function pairOf<T>(all: readonly T[], n: number, step: number): [T, T] {
  const N = (all.length * (all.length - 1)) / 2; let k = mod(n * step + 7, N);
  for (let i = 0; i < all.length; i++) { const left = all.length - 1 - i; if (k < left) return n % 2 ? [all[i + 1 + k], all[i]] : [all[i], all[i + 1 + k]]; k -= left; }
  return [all[0], all[1]];
}
/** Five for this day, the same on both phones */
export function jinxOf(day: string): JinxQ[] {
  const n = dayNo(day), who = (i: number): JinxQ => ({ kind: 'who', n: mod((n * 3 + i) * 17, WHO) });
  return [who(0), { kind: 'eat', two: pairOf(eats, n, 37) }, who(1), { kind: 'after', two: pairOf(afters, n, 53) }, who(2)];
}
export const same = (a: JinxPick[], b: JinxPick[]): boolean[] => a.map((x, i) => x === b[i]);
export const score = (a: JinxPick[], b: JinxPick[]): number => same(a, b).filter(Boolean).length;
/** The day in hearts, for passing on: it says how it went and nothing about what */
export const hearts = (a: JinxPick[], b: JinxPick[]): string => same(a, b).map(x => (x ? '💗' : '🤍')).join('');
/** Which of the two "0" is, on both phones: the one whose number comes first */
export const firstOf = (me: string, them: string): boolean => me.toLowerCase() < them.toLowerCase();
/** The day before, on the same calendar */
export const dayBefore = (day: string): string => new Date(Date.parse(`${day}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
const picksOf = (x: unknown): JinxPick[] | null => (Array.isArray(x) && x.length === FIVE && x.every(v => v === 0 || v === 1) ? (x as JinxPick[]) : null);
export const jinxFrom = (x: any): JinxDay => ({ mine: picksOf(x?.mine), played: x?.played === true, theirs: picksOf(x?.theirs), run: Number.isInteger(x?.run) ? x.run : 0, called: x?.called === 'me' || x?.called === 'them' ? x.called : null });
