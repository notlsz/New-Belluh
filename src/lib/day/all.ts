// Who's been together the longest? (docs/day.md) One list for a group chat or a family: two names and a day for each, sealed on the phone that puts them there. The longest first; the
// numbers go up by themselves every night. Pure, so it's tested (tests/everybody.test.ts).
import { seal, unseal } from '../ask/quiz.ts';
import { dateKey, dayNumber, localDate } from '../deck.ts';
import { nameFrom } from '../invite.ts';
import { ahead, canBe, type Big } from './count.ts';

/** `u`: the last day that counts, for two who aren't counting any more. Nobody's asked why, and nothing on the list says so. */
export interface Two { a: string; b: string; d: string; u?: string }
export interface Row extends Two { n: number; days: number }

/** Whatever's on a list was written by somebody else's phone */
export function twoFrom(x: any, now = new Date()): Two | null {
  const a = nameFrom(typeof x?.a === 'string' ? x.a : ''), b = nameFrom(typeof x?.b === 'string' ? x.b : ''), d = typeof x?.d === 'string' ? x.d.slice(0, 10) : '', u = typeof x?.u === 'string' ? x.u.slice(0, 10) : '';
  return a && b && canBe(d, now) ? { a, b, d, ...(u && canBe(u, now) && u >= d ? { u } : {}) } : null;
}
export const sealTwo = (t: Two, key: string): Promise<string> => seal(t, key, 'day-two');
export const openTwoOn = async (shut: string, key: string, now = new Date()): Promise<Two | null> => twoFrom(await unseal(shut, key, 'day-two'), now);

export const daysOf = (t: Two, now = new Date()): number => dayNumber(localDate(t.d), t.u ? localDate(t.u)! : now) ?? 1;
/** The longest first; whoever was there first, when it's the same day */
export const ranked = (l: (Two & { n: number })[], now = new Date()): Row[] => l.map(t => ({ ...t, days: daysOf(t, now) })).sort((x, y) => y.days - x.days || x.n - y.n);
export const between = (l: Row[]): number => l.reduce((n, t) => n + t.days, 0);
/** Whose big day is next, today included */
export function nextOn(l: Row[], now = new Date(), place: string | null = null): { row: Row; big: Big } | null {
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  let best: { row: Row; big: Big } | null = null;
  for (const row of l) if (!row.u) { const one = localDate(row.d)!, big = dateKey(one) === dateKey(now) ? ahead(one, now, 1, place)[0] : ahead(one, yesterday < one ? now : yesterday, 1, place)[0]; if (big && (!best || big.on < best.big.on)) best = { row, big }; }
  return best;
}
