// One drawing a day for the two of them (docs/draw-me.md): what's drawn today, the same all over the world, which days have a catch, and what
// comes back from the database. Pure, so it's tested (tests/draw.test.ts).
import { colorOf, fromLch, toLch } from '../colors.ts';
import { unpack, type Rule } from './ink.ts';
import { priceFrom, quoteFrom, ROOMS, type Room, type Work } from './work.ts';

/** How many there are in i18n/ui/draw.ts (prompts); the first is only them, for the very first day */
export const PROMPTS = 40;
const dayIndex = (key: string) => Math.floor(Date.parse(`${key}T12:00:00Z`) / 86_400_000);
/** Three days in seven have a catch, and nobody's first */
const CATCHES: (Rule | null)[] = [null, 'dark', null, 'once', null, 'turning', null, null, 'broom', null, 'five', null, 'dark', null];
export function commissionOf(day: string, any: boolean): { prompt: number; rule: Rule } {
  if (!any) return { prompt: 0, rule: 'plain' }; const n = dayIndex(day);
  return { prompt: 1 + ((n * 17) % (PROMPTS - 1) + (PROMPTS - 1)) % (PROMPTS - 1), rule: CATCHES[((n % CATCHES.length) + CATCHES.length) % CATCHES.length] ?? 'plain' };
}

export interface Row { day: string; slot: string; work: Work; prompt: number | null; price: number | null; at: string; /** Whose museum it was put in: decides who drew it */ mine: boolean; ofMe: boolean; link: string | null; /** The other one drew that day too, also if it's been taken down since */ pair: boolean }
/** `mine`: it's from my own rows. In one that came with a link and ends in "-me", whoever keeps it is the one in the picture. */
export function rowFrom(x: any, mine: boolean, me: string, them: string): Row | null {
  const drawing = unpack(x?.ink), day = typeof x?.day === 'string' ? x.day.slice(0, 10) : '', slot = typeof x?.slot === 'string' ? x.slot : 'day'; if (!drawing || !/^\d{4}-\d\d-\d\d$/.test(day)) return null;
  const kept = slot.endsWith('-me'), ofMe = mine === kept, whole = (v: unknown, a: number, b: number, or: number) => (Number.isInteger(v) && (v as number) >= a && (v as number) <= b ? (v as number) : or);
  return { day, slot, mine, ofMe, pair: x.pair === true, link: slot === 'day' ? null : slot.replace(/-me$/, ''), prompt: slot === 'day' ? whole(x.prompt, 0, 400, 0) % PROMPTS : null, price: priceFrom(x.price), at: typeof x.at === 'string' ? x.at : `${day}T12:00:00Z`, work: { drawing, quote: quoteFrom(x.quote), tries: whole(x.tries, 1, 99, 1), hour: whole(x.hour, 0, 23, 12), muse: ofMe ? me : them, artist: ofMe ? them : me } };
}
export interface DrawDay { mine: Row | null; theirs: Row | null; played: boolean; prompt: number | null; any: boolean; run: number }
export function drawDayFrom(x: any, me: string, them: string): DrawDay | null {
  if (!x || typeof x !== 'object') return null;
  return { mine: rowFrom(x.mine, true, me, them), theirs: rowFrom(x.theirs, false, me, them), played: x.played === true, prompt: Number.isInteger(x.prompt) ? x.prompt : null, any: x.any === true, run: Number.isInteger(x.run) ? x.run : 0 };
}

/** One day of the museum: what each drew of the other. Both may have kept the same two from a link; they hang once. */
export interface Bay { day: string; works: Row[]; /** Only one of them came, and the day is over: whose place stayed empty */ missed: 'me' | 'them' | null }
export function baysOf(rows: Row[], today: string): Bay[] {
  const seen = new Set<string>(), by = new Map<string, Row[]>();
  for (const r of rows) { const id = `${r.day}|${r.link ?? 'day'}|${r.ofMe}`; if (seen.has(id)) continue; seen.add(id); by.set(r.day, [...(by.get(r.day) ?? []), r]); }
  return [...by.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([day, works]) => { const own = works.filter(w => !w.link), alone = own.length === 1 && !own[0].pair && dayIndex(day) < dayIndex(today) - 1; return { day, works: works.sort((a, b) => Number(b.ofMe) - Number(a.ofMe)), missed: alone ? (own[0].ofMe ? 'me' : 'them') : null }; });
}

/** Somebody's room: the color they wear, else rose for one of the two and blue for the other */
export function roomOf(color: string | null | undefined, first: boolean): Room {
  const c = colorOf(color); if (!c) return ROOMS[first ? 0 : 1]; const [, C, h] = toLch(c.shell), k = Math.max(C, .02);
  return { bg: c.bg, deep: fromLch(.82, k * 1.25, h), paper: fromLch(.985, Math.min(.012, k * .2), h), frame: fromLch(.8, k * 1.45, h), cloth: fromLch(.66, k * 1.8, h) };
}
