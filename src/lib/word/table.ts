// Who plays, who said it, who heard it, who owes what (docs/dont-say-it.md). The same shape for two on two phones, a whole table, one phone in the
// middle of it, and a couple in Belluh. Pure, so it's tested (tests/word.test.ts). What comes through a link is read as if a stranger had written it.
import { nameFrom } from '../invite.ts';
import { quoteFrom } from '../quote.ts';
import { dayIn, isDay } from './day.ts';
import { PICS, type Cost } from './where.ts';

/** What whoever said it makes of it: fine, it doesn't count, or it's been paid */
export type Plea = 'fair' | 'not' | 'paid';
export const PLEAS: readonly Plea[] = ['fair', 'not', 'paid'];
export interface Seat { n: number; name: string; /** When they last looked at a word, in ms */ looked: number | null; /** Said by whoever knows better than this clock: theirs is another day (src/components/word/useOurs.ts) */ on?: boolean }
export interface Slip { k: string; day: string; /** Whose mouth it came out of */ who: number; /** Who heard it; the same one, if they owned up */ by: number; quote: string; plea: Plea | null; at: number; /** In Belluh each has the word of their own day and language, or one that was banned for them */ word?: string }
export interface Table {
  two: boolean; /** Which language's words it's played with (src/lib/word/lists) */ list: string; /** Whose midnight */ tz: string; /** The first day it counts */ from: string;
  /** What a slip costs: a place in the list of its kind (src/lib/word/where.ts) */ cost: number; /** The same as whoever set it picked it, where they live: a picture and what they call it */ price?: Cost | null; seats: Seat[]; slips: Slip[]; me: number; own: boolean;
}
export const LINE = 90, SEATS = 40;
export const counts = (s: Slip): boolean => s.plea !== 'not';
/** Still to be paid */
export const owed = (s: Slip): boolean => counts(s) && s.plea !== 'paid';
export const said = (t: Pick<Table, 'slips'>, who: number, day?: string): Slip[] => t.slips.filter(s => s.who === who && (!day || s.day === day) && counts(s));
export const seatOf = (t: Pick<Table, 'seats'>, n: number): Seat | undefined => t.seats.find(s => s.n === n);
export const otherOf = (t: Pick<Table, 'seats' | 'me'>): Seat | undefined => t.seats.find(s => s.n !== t.me);
/** Has seen the word of the day it is there now. Before that, nothing they say counts. */
export const inOn = (s: Seat | undefined, day: string, tz: string): boolean => s?.on ?? (!!s?.looked && dayIn(tz, s.looked) === day);
/** The day that's being played, or null while it's still to come */
export const dayNow = (t: Pick<Table, 'tz' | 'from'>, now: number): string | null => { const d = dayIn(t.tz, now); return d >= t.from ? d : null; };
/** Everybody, the one who said it most on top. Whoever has the same keeps the order they sat down in. */
export const ranked = (t: Table, day: string): { seat: Seat; n: number }[] => t.seats.map(seat => ({ seat, n: said(t, seat.n, day).length })).sort((a, b) => b.n - a.n || a.seat.n - b.seat.n);
/** The last day before this one that whoever holds this phone played, to look back at once. Whoever has only just sat down has nothing to look back at. */
export function lastDay(t: Pick<Table, 'slips' | 'seats' | 'me' | 'tz'>, before: string): string | null { const looked = seatOf(t, t.me)?.looked; if (!looked) return null; return [dayIn(t.tz, looked), ...t.slips.filter(counts).map(s => s.day)].filter(d => d < before).sort().pop() ?? null; }

// ---------- What's sealed ----------

/** Who set it, and, when it's for two, who it's for */
export interface Card { a: string; m?: string; /** What a slip costs */ c: number; /** And what that is where they are. A card from before there was more than one list of prices has none. */ p?: Cost }
/** A picture we have and a few words: it's shown to somebody as if a stranger had written it */
const priceFrom = (x: unknown): Cost | null => { if (!Array.isArray(x) || x.length !== 2 || !x.every(s => typeof s === 'string')) return null; const pic = x[0] as string, what = quoteFrom(x[1], 48); return PICS.has(pic) && what ? [pic, what] : null; };
export function cardFrom(x: any): Card | null { const a = nameFrom(typeof x?.a === 'string' ? x.a : ''), m = nameFrom(typeof x?.m === 'string' ? x.m : ''); const p = priceFrom(x?.p); return a ? { a, ...(m ? { m } : {}), c: whole(x?.c, 0, 9, 0), ...(p ? { p } : {}) } : null; }
export const seatFrom = (x: any): string => nameFrom(typeof x?.n === 'string' ? x.n : '');
export const lineFrom = (x: any): string => quoteFrom(x?.q, LINE);
const whole = (v: unknown, a: number, b: number, or: number) => (Number.isInteger(v) && (v as number) >= a && (v as number) <= b ? (v as number) : or);

/** A table the way the database tells it, before its seals are opened */
export interface Raw { rev: number; now: number; two: boolean; card: string; lang: string; tz: string; day: string; invite: string | null; seats: { n: number; name: string; looked: number | null }[]; slips: { k: number; day: string; who: number; by: number; quote: string | null; plea: number | null; at: number }[] }
export function rawFrom(x: any): Raw | null {
  if (!x || typeof x !== 'object' || typeof x.card !== 'string' || !isDay(x.day) || !Array.isArray(x.seats)) return null;
  return {
    rev: whole(x.rev, 0, 1e9, 0), now: Number(x.now) || Date.now(), two: x.two === true, card: x.card, lang: String(x.lang ?? 'en'), tz: String(x.tz ?? 'UTC'), day: x.day, invite: typeof x.invite === 'string' ? x.invite : null,
    seats: x.seats.filter((s: any) => Number.isInteger(s?.n) && typeof s.name === 'string').map((s: any) => ({ n: s.n, name: s.name, looked: Number(s.looked) || null })),
    slips: (Array.isArray(x.slips) ? x.slips : []).filter((s: any) => Number.isInteger(s?.k) && Number.isInteger(s.who) && Number.isInteger(s.by) && isDay(s.day)).map((s: any) => ({ k: s.k, day: s.day, who: s.who, by: s.by, quote: typeof s.quote === 'string' ? s.quote : null, plea: Number.isInteger(s.plea) ? s.plea : null, at: Number(s.at) || 0 })),
  };
}
export const pleaFrom = (v: unknown): Plea | null => (Number.isInteger(v) ? PLEAS[v as number] ?? null : null);

/** Names at one table are told apart by more than their seat: a second Sam is "Sam 2" */
export function apart(names: string[]): string[] { const n = new Map<string, number>(); return names.map(x => { const k = x.toLocaleLowerCase(), i = (n.get(k) ?? 0) + 1; n.set(k, i); return i > 1 ? `${x} ${i}` : x; }); }
