// What day it is of the two of them, how far that is from day 999,999, and how far apart two people are who each say when it started (docs/day.md).
// Day 1 is the day itself, the way couples count in Seoul and Tokyo (src/lib/deck.ts). Pure, so it's tested (tests/day.test.ts).
import { dateKey, dayNumber, localDate } from '../deck.ts';

/** Where it ends. 2,738 years after it began. */
export const LAST = 999_999;
/** The date of the nth day. A calendar goes that far: day 999,999 of a couple that began in 2026 is in the year 4764. */
export const dayOn = (one: Date, n: number): Date => new Date(one.getFullYear(), one.getMonth(), one.getDate() + n - 1);
export const left = (n: number): number => LAST - n;
/** Whole days between two dates, whoever was first */
export function apart(a: string, b: string): number {
  const x = localDate(a), y = localDate(b); if (!x || !y) return 0;
  return Math.abs(Math.round((Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) - Date.UTC(y.getFullYear(), y.getMonth(), y.getDate())) / 86_400_000));
}
/** A second for each day they're apart, a minute at most: nobody makes up for eleven years at once */
export const seconds = (days: number): number => Math.min(60, days);

/** Today or earlier, and not before anybody's grandparents were young: what can be somebody's day 1 */
export const canBe = (v: string, now = new Date()): boolean => dayNumber(localDate(v), now) !== null;
export const today = (now = new Date()): string => dateKey(now);

/** The days worth looking forward to: the hundreds of the first year, 500, every thousand, and each year. The nearest ones first. */
export interface Big { day: number; /** Which year it is, when it's a year and not a round number */ years?: number; /** Which month, where the first year's are kept */ months?: number; on: Date }
const ROUND = [100, 200, 300, 500];
/** Where the first year has a day every month: mêsversário, cumplemes, mesiversario, monthsary, ay dönümü, miesięcznica. In Japan it's the first, the third and the sixth. */
const MONTHLY = new Set('BR MX AR CO CL PE EC UY ES IT PH ID TR PL'.split(' '));
export const monthsAt = (place: string | null | undefined): number[] => (place === 'JP' ? [1, 3, 6] : place && MONTHLY.has(place) ? Array.from({ length: 11 }, (_, i) => i + 1) : []);
export function ahead(one: Date, now = new Date(), many = 4, place: string | null = null): Big[] {
  const n = dayNumber(one, now); if (!n) return [];
  // Two and two: in Seoul the 22nd day is one as well
  const all: Big[] = [...(place === 'KR' ? [22] : []), ...ROUND, ...Array.from({ length: 40 }, (_, i) => (i + 1) * 1000)].filter(d => d > n).map(d => ({ day: d, on: dayOn(one, d) }));
  for (const m of n < 370 ? monthsAt(place) : []) { const on = new Date(one.getFullYear(), one.getMonth() + m, one.getDate()); if (on.getDate() !== one.getDate()) on.setDate(0); const d = dayNumber(one, on)!; if (d > n) all.push({ day: d, months: m, on }); }
  for (let y = 1, left = many; left > 0 && y <= 100; y++) {
    // February 29 comes round on the 28th, the way it does for a birthday
    const on = new Date(one.getFullYear() + y, one.getMonth(), one.getDate()); if (on.getMonth() !== one.getMonth()) on.setDate(0);
    const d = dayNumber(one, on)!; if (d > n) { all.push({ day: d, years: y, on }); left--; }
  }
  return all.sort((a, b) => a.day - b.day || (b.years ?? 0) - (a.years ?? 0)).filter((x, i, l) => !i || l[i - 1].day !== x.day).slice(0, many);
}
/** Is it one today? A year first, since a year is what people celebrate. */
export function bigToday(one: Date, now = new Date()): { day: number; years?: number } | null {
  const n = dayNumber(one, now); if (!n || n < 2) return null;
  const y = now.getFullYear() - one.getFullYear(), on = new Date(now.getFullYear(), one.getMonth(), one.getDate()); if (on.getMonth() !== one.getMonth()) on.setDate(0);
  if (y > 0 && dateKey(on) === dateKey(now)) return { day: n, years: y };
  return ROUND.includes(n) || n % 1000 === 0 ? { day: n } : null;
}
/** In the week of New Year's Eve, to its first day: which day the new year begins on. That's what everybody's counting then. */
export function newYear(one: Date, now = new Date()): { on: Date; n: number } | null {
  const late = now.getMonth() === 11 && now.getDate() >= 26, on = new Date(now.getFullYear() + (late ? 1 : 0), 0, 1); if (!late && !(now.getMonth() === 0 && now.getDate() === 1)) return null;
  const n = dayNumber(one, on); return n ? { on, n } : null;
}
