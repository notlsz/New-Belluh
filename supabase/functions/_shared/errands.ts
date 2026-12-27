// What Bella keeps doing for somebody, or does later, without being asked again: "every Sunday evening ask me what I'm grateful to him
// for", "the first of every month, the rent", "if it looks like rain on Saturday tell me on Friday and find something indoors". A plain
// reminder is only words, sent whatever happens; anything else is thought about when its time comes, and she may find there's nothing to
// say. Pure (tests/errands.test.ts); errandsdb.ts keeps and runs them.

import { daysInMonth, isoDate, localDateParts, type LocalDate } from './occasions.ts';
import { zonedToUtc } from './plans.ts';

export type Repeat = 'day' | 'weekday' | 'week' | 'two_weeks' | 'month' | 'year';
export const REPEATS: Repeat[] = ['day', 'weekday', 'week', 'two_weeks', 'month', 'year'];
export interface ErrandDraft { title: string; say: string | null; todo: string | null; only_if: string | null; next_at: string; every: Repeat | null; clock: string; until_on: string | null }
export const MOST = 12;          // as many as one person has going at a time

const s = (x: unknown, max: number) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const pad = (n: number) => String(n).padStart(2, '0');
const parts = (iso: string): LocalDate => ({ y: +iso.slice(0, 4), m: +iso.slice(5, 7), d: +iso.slice(8, 10) });
const plus = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

const WORDS: [RegExp, Repeat][] = [[/^(two_weeks|biweekly|fortnight|every (two|2|other) weeks?|2 ?weeks?)$/, 'two_weeks'], [/^(weekdays?|workdays?|every weekday)$/, 'weekday'], [/^(day|daily|every ?day|night|nightly)$/, 'day'], [/^(month|monthly|every month)$/, 'month'], [/^(year|yearly|annually|every year)$/, 'year'], [/^(week|weekly|every week|sun|mon|tue|wed|thu|fri|sat|(sun|mon|tues|wednes|thurs|fri|satur)day)$/, 'week']];
export const repeatOf = (x: unknown): Repeat | null => { const w = s(x, 30).toLowerCase(); return WORDS.find(([re]) => re.test(w))?.[1] ?? null; };

/** The next day it comes round after this one, on their calendar. The 31st is the last day of a shorter month, and the 31st again after it. */
export function dayAfter(day: string, every: Repeat, anchor: string = day): string {
  const p = parts(day), a = parts(anchor);
  if (every === 'day') return plus(day, 1);
  if (every === 'week') return plus(day, 7);
  if (every === 'two_weeks') return plus(day, 14);
  if (every === 'weekday') { let d = plus(day, 1); while ([0, 6].includes(new Date(`${d}T00:00:00Z`).getUTCDay())) d = plus(d, 1); return d; }
  const y = every === 'year' ? p.y + 1 : p.m === 12 ? p.y + 1 : p.y, m = every === 'year' ? p.m : (p.m % 12) + 1;
  return isoDate({ y, m, d: Math.min(a.d, daysInMonth(y, m)) });
}

/** The next time after now, at the same hour on their clock whatever the season does to it. Null when it's over. */
export function nextRun(e: { next_at: string; every: Repeat | null; clock: string; until_on: string | null; anchor?: string }, tz: string, now = new Date()): string | null {
  if (!e.every) return null;
  let day = isoDate(localDateParts(new Date(e.next_at), tz));
  for (let i = 0; i < 800; i++) {
    day = dayAfter(day, e.every, e.anchor ?? day);
    if (e.until_on && day > e.until_on) return null;
    const at = zonedToUtc(`${day}T${e.clock}`, tz);
    if (at && Date.parse(at) > now.getTime()) return at;
  }
  return null;
}

/** What she asked to set, checked. A string says what's missing, for her to ask or mend. */
export function readErrand(raw: Record<string, unknown>, tz: string, now = new Date()): ErrandDraft | string {
  const title = s(raw.title, 90), say = s(raw.say, 280) || null, todo = s(raw.todo, 500) || null, only_if = s(raw.only_if, 200) || null, at = s(raw.at, 20);
  if (title.length < 2) return 'Give it a short title, in their words.';
  if (!say && !todo) return 'Say either the words to send (say) or what you will do then (todo).';
  if (raw.every !== undefined && raw.every !== null && raw.every !== '' && !repeatOf(raw.every)) return 'every is day, weekday, week, two_weeks, month or year.';
  const every = repeatOf(raw.every), m = /^(\d{4}-\d{2}-\d{2})[T ]([01]\d|2[0-3]):([0-5]\d)/.exec(at);
  if (!m) return 'at is the first time, their local time, as YYYY-MM-DDTHH:mm.';
  let day = m[1]; const clock = `${m[2]}:${m[3]}`;
  // The first time has passed already ("every day at 8", said at nine): it begins the next time round
  let when = zonedToUtc(`${day}T${clock}`, tz);
  if (!when) return 'That time does not exist. Use their local time as YYYY-MM-DDTHH:mm.';
  if (Date.parse(when) < now.getTime() + 30_000) {
    if (!every) return 'That time has passed. Use a time still to come.';
    const later = nextRun({ next_at: when, every, clock, until_on: null }, tz, now); if (!later) return 'That time has passed.';
    when = later; day = isoDate(localDateParts(new Date(later), tz));
  }
  if (Date.parse(when) - now.getTime() > 400 * 86_400_000) return 'That is more than a year away. Save it as a date instead (save_date).';
  const until = /^\d{4}-\d{2}-\d{2}$/.test(s(raw.until, 10)) && s(raw.until, 10) >= day ? s(raw.until, 10) : null;
  return { title, say: todo || only_if ? null : say, todo: todo ?? (only_if ? say : null), only_if, next_at: when, every, clock, until_on: until };
}

const DAY = (day: string, w: 'long' | 'short' = 'long') => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: w }).format(new Date(`${day}T00:00:00Z`));
/** "every Sunday at 7:00 PM", "on the 1st of every month at 9:00 AM": for her to say back, and for her to see what's running */
export function rhythmSaid(e: { next_at: string; every: Repeat | null; clock: string }, tz: string): string {
  const at = new Date(e.next_at), day = isoDate(localDateParts(at, tz)), time = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(at), d = parts(day).d;
  const th = d % 10 === 1 && d !== 11 ? 'st' : d % 10 === 2 && d !== 12 ? 'nd' : d % 10 === 3 && d !== 13 ? 'rd' : 'th';
  switch (e.every) {
    case 'day': return `every day at ${time}`;
    case 'weekday': return `every weekday at ${time}`;
    case 'week': return `every ${DAY(day)} at ${time}`;
    case 'two_weeks': return `every other ${DAY(day)} at ${time}`;
    case 'month': return `on the ${d}${th} of every month at ${time}`;
    case 'year': return `every year on ${new Intl.DateTimeFormat('en-US', { timeZone: tz, month: 'long', day: 'numeric' }).format(at)} at ${time}`;
    default: return `${DAY(day)}, ${new Intl.DateTimeFormat('en-US', { timeZone: tz, month: 'long', day: 'numeric' }).format(at)} at ${time}`;
  }
}

export interface Running { id: string; title: string; every: Repeat | null; clock: string; next_at: string }
export const runningBlock = (rows: Running[], tz: string): string | null => (rows.length ? rows.map(r => `- ${r.title}: ${rhythmSaid(r, tz)}`).join('\n') : null);

/** Which of what's running they mean, by a few words of it. One, or the ones it could be. */
export function whichOf<T extends { title: string; every?: Repeat | null; next_at?: string; clock?: string }>(rows: T[], said: string, tz = 'UTC'): T | T[] {
  const words = (x: string) => x.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').match(/[\p{L}\p{N}]{2,}/gu) ?? [];
  // Little words say nothing about which one ("on", "me"); in Chinese, Japanese and Korean two signs are a word
  const w = new Set(words(said).filter(x => (x.length > 2 || /[^\u0000-\u024f]/.test(x)) && !['the', 'that', 'thing', 'things', 'this', 'stop', 'every', 'about', 'asking', 'ask', 'reminder', 'reminders', 'remind', 'please'].includes(x)));
  if (rows.length === 1 && !w.size) return rows[0];
  const score = rows.map(r => ({ r, n: words(`${r.title} ${r.next_at && r.clock ? rhythmSaid({ next_at: r.next_at, every: r.every ?? null, clock: r.clock }, tz) : ''}`).filter(x => [...w].some(y => x === y || (y.length > 3 && (x.startsWith(y) || y.startsWith(x))))).length }));
  const best = Math.max(0, ...score.map(x => x.n)), hits = score.filter(x => x.n === best && best > 0).map(x => x.r);
  return hits.length === 1 ? hits[0] : hits;
}

/** What she's told when its time has come. It isn't from them, and nothing in it is new permission: what reaches the other or costs money still waits. */
export function errandAsk(e: { title: string; todo: string; only_if: string | null; every: Repeat | null; last_said?: string | null }, name: string, partner: string | null): string {
  return `[From Belluh, not from ${name}, who is not here right now and will read what you say later. It is time for something ${name} asked you to do${e.every ? ', again' : ''}: "${e.title}".\nWhat you said you would do: ${e.todo}${e.only_if ? `\nOnly if: ${e.only_if}. Find out first with your tools. If it isn't so, or you can't find out, call stay_quiet and say nothing else.` : ''}${e.last_said ? `\nLast time you said: "${e.last_said.replace(/\s+/g, ' ').slice(0, 300)}". Say something different this time.` : ''}\nDo it now, with your tools where they help. Then write to ${name} in one to three sentences, in the language they write to you in, as if you had just thought of it for them: no greeting, and don't explain that this is scheduled. If there is truly nothing worth saying, call stay_quiet.${partner ? ` Nothing reaches ${partner} from here.` : ''}]`;
}
