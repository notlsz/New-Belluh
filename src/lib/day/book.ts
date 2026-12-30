// The book (docs/day.md): everybody writes the two of them one line, and it opens on the day they get to where whoever wrote it is now. Whoever's been together for 20,723 days is read
// fifty-six years on; whoever isn't ahead of them gets a morning of their own, one a day. The server holds each line back until its day and can't read any of it.
// Pure but for the browser's cryptography, so it's tested (tests/book.test.ts).
import { seal, unseal } from '../ask/quiz.ts';
import { dateKey, dayNumber, localDate } from '../deck.ts';
import { nameFrom } from '../invite.ts';
import { canBe, dayOn } from './count.ts';
import { until } from './letter.ts';

/** Whoever writes: two names and the day it started, or one name. `u` is the last day that counts, for two who aren't counting any more: a grandmother writes for both of them. */
export interface Who { a: string; b?: string; d?: string; u?: string }
/** One of them in the book. `on` is when their line opens, null when they only wanted to be in it; `days` what day they're on, null for somebody on their own. */
export interface Entry { n: number; who: Who; on: string | null; read: boolean; days: number | null }
export const LONG = 400;
/** Who's usually ahead of two people, and about how many days: what the first page shows before anybody has written */
export const OLDER = [['grand', 20_723], ['parents', 11_204], ['friends', 2_804]] as const;

/** Whatever's in it was written by somebody else's phone */
export function whoFrom(x: any, now = new Date()): Who | null {
  const text = (v: unknown) => (typeof v === 'string' ? v : ''), a = nameFrom(text(x?.a)), b = nameFrom(text(x?.b)), d = text(x?.d).slice(0, 10), u = text(x?.u).slice(0, 10); if (!a) return null;
  return b && canBe(d, now) ? { a, b, d, ...(u && canBe(u, now) && u >= d ? { u } : {}) } : { a, ...(b ? { b } : {}) };
}
export const sealWho = (w: Who, key: string): Promise<string> => seal(w, key, 'day-who');
export const openWho = async (shut: string, key: string, now = new Date()): Promise<Who | null> => whoFrom(await unseal(shut, key, 'day-who'), now);
export const sealLine = (text: string, key: string): Promise<string> => seal({ t: text.trim().slice(0, LONG) }, key, 'day-line');
export const openLine = async (shut: string, key: string): Promise<string | null> => { const x: any = await unseal(shut, key, 'day-line'); return typeof x?.t === 'string' && x.t ? x.t.slice(0, LONG) : null; };

export const namesOf = (w: Who): string => (w.b ? `${w.a} & ${w.b}` : w.a);
export const daysOf = (w: Who, now = new Date()): number | null => (w.d ? dayNumber(localDate(w.d), w.u ? localDate(w.u)! : now) : null);
/** When the two of them, who began on `one`, get to that day. Null for anybody who isn't ahead of them: theirs is the next morning that's free, and the server knows which that is. */
export function getsThere(one: string, days: number | null, now = new Date()): string | null { const from = localDate(one), here = dayNumber(from, now); return from && here && days && days > here ? dateKey(dayOn(from, days)) : null; }

export const isOpen = (e: Entry, broken = false, now = new Date()): boolean => !!e.on && (broken || until(e.on, now) <= 0);
/** The way ahead of them: what's open and hasn't been read, then everything by its day, then whoever only gave their names; what they've read comes last, the newest first */
export function road(all: Entry[], broken = false, now = new Date()): Entry[] {
  const place = (e: Entry) => (e.read ? 3 : !e.on ? 2 : isOpen(e, broken, now) ? 0 : 1);
  return [...all].sort((x, y) => place(x) - place(y) || (x.read ? (y.on ?? '').localeCompare(x.on ?? '') : (x.on ?? '').localeCompare(y.on ?? '')) || x.n - y.n);
}
/** What everybody else sees of it: who's been together the longest, then whoever came on their own */
export const longest = (all: Entry[]): Entry[] => [...all].sort((x, y) => (y.days ?? 0) - (x.days ?? 0) || x.n - y.n);
export const between = (all: Entry[]): number => all.reduce((n, e) => n + (e.days ?? 0), 0);

/** Until two are left standing: the ones who are still counting, by how long, and when the number passes each of them. It hurries where nobody is, and takes its time over the last few. */
export interface Fall { n: number; days: number; at: number }
export function standing(all: Entry[]): { falls: Fall[]; last: Entry[]; ms: number } {
  const up = all.filter(e => e.days && !e.who.u).sort((x, y) => x.days! - y.days! || x.n - y.n), top = up[up.length - 1]?.days ?? 0, last = up.filter(e => e.days === top), first = up.filter(e => e.days !== top);
  const each = Math.max(260, Math.min(1500, 16_000 / Math.max(1, first.length))); let t = 1400;
  const falls = first.map((e, i) => { const left = first.length - i, same = i > 0 && first[i - 1].days === e.days; if (!same && i) t += each * (left <= 5 ? 1.35 + (5 - left) * .4 : 1); return { n: e.n, days: e.days!, at: Math.round(t) }; });
  return { falls, last, ms: Math.round((falls.length ? t : 0) + (last.length ? 4200 : 0)) };
}
/** What the number says so many milliseconds in */
export function numberAt(ms: number, s: { falls: Fall[]; last: Entry[]; ms: number }): number {
  const stops = [{ at: 0, days: 1 }, ...s.falls, { at: s.ms, days: s.last[0]?.days ?? 1 }]; if (ms >= s.ms) return stops[stops.length - 1].days;
  for (let i = 1; i < stops.length; i++) if (ms < stops[i].at) { const a = stops[i - 1], b = stops[i], p = (ms - a.at) / Math.max(1, b.at - a.at), slow = i === stops.length - 1 ? 1 - (1 - p) ** 3 : p; return Math.max(1, Math.floor(a.days + (b.days - a.days) * slow)); }
  return stops[stops.length - 1].days;
}

/** New Year's Eve in the room: the last ten seconds of the year, 10 to 1, and 0 while the new one is looked at. Null for the rest of it. `next`: when to look again. */
export const eveOf = (now: Date): { at: number | null; next: number } => {
  const y = now.getFullYear(), left = +new Date(y + 1, 0, 1) - +now, since = +now - +new Date(y, 0, 1);
  return since < 12_000 ? { at: 0, next: 12_000 - since } : left <= 10_000 ? { at: Math.ceil(left / 1000), next: left % 1000 || 1000 } : { at: null, next: Math.min(left - 10_000, 3_600_000) };
};
