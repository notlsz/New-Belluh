// Plot Twist (docs/plot-twist.md): three either-ors that turn out to be a date. What's asked, which evenings, who it's from and what was picked
// are sealed in the browser; the key is in the link after its #, which no server is ever sent. Pure, so it's tested (tests/ask.test.ts).
import { nameFrom } from '../invite.ts';
import type { Country } from '../../i18n/core.ts';

export const EAT = { ramen: '🍜', sushi: '🍣', tacos: '🌮', pizza: '🍕', burgers: '🍔', dumplings: '🥟', hotpot: '🍲', kbbq: '🥩', curry: '🍛', pasta: '🍝', tapas: '🥘', doner: '🥙', gelato: '🍨', cake: '🍰', coffee: '☕', boba: '🧋', wine: '🍷' } as const;
export const AFTER = { walk: '🌙', arcade: '🕹️', karaoke: '🎤', movie: '🍿', bowling: '🎳', museum: '🖼️', books: '📚', sunset: '🌇', beach: '🏖️', booth: '📸', golf: '⛳', skating: '⛸️', live: '🎶', wheel: '🎡', stars: '🔭', market: '🛍️', games: '🎲' } as const;
export type Eat = keyof typeof EAT;
export type After = keyof typeof AFTER;
export const eats = Object.keys(EAT) as Eat[], afters = Object.keys(AFTER) as After[];

/** What two people there would really do on a first date, the ones a reader sees first */
const FIRST: Partial<Record<Country, { eat: [Eat, Eat]; after: [After, After] }>> = {
  US: { eat: ['ramen', 'tacos'], after: ['arcade', 'walk'] }, JP: { eat: ['coffee', 'gelato'], after: ['wheel', 'walk'] }, KR: { eat: ['pasta', 'kbbq'], after: ['booth', 'walk'] },
  CN: { eat: ['hotpot', 'boba'], after: ['movie', 'walk'] }, FR: { eat: ['wine', 'ramen'], after: ['movie', 'walk'] }, IT: { eat: ['wine', 'gelato'], after: ['live', 'walk'] },
  ES: { eat: ['tapas', 'wine'], after: ['movie', 'walk'] }, MX: { eat: ['tacos', 'sushi'], after: ['karaoke', 'walk'] }, BR: { eat: ['pizza', 'burgers'], after: ['beach', 'movie'] }, PT: { eat: ['gelato', 'pizza'], after: ['sunset', 'movie'] },
};
const GERMAN = { eat: ['doner', 'pizza'], after: ['movie', 'walk'] } as { eat: [Eat, Eat]; after: [After, After] };
export interface Choice { eat: [Eat, Eat]; after: [After, After] }
export const firstChoice = (country: Country, lang = 'en'): Choice => (lang === 'de' ? GERMAN : FIRST[country] ?? FIRST.US!);
/** Two others, never the ones it has */
export function shuffled(now: Choice, random = Math.random): Choice {
  const two = <T,>(all: T[], not: readonly T[]): [T, T] => { const left = all.filter(x => !not.includes(x)), a = left[Math.floor(random() * left.length)], rest = left.filter(x => x !== a); return [a, rest[Math.floor(random() * rest.length)]]; };
  return { eat: two(eats, now.eat), after: two(afters, now.after) };
}

// ---------- Evenings ----------
const two = (n: number) => String(n).padStart(2, '0');
export const dayKey = (d: Date): string => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`));
/** Noon on that day, on this calendar: only for writing the day out */
export const dayOf = (key: string): Date => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); };
/** From tomorrow, two weeks of them */
export const eveningsFrom = (now: Date, n = 14): string[] => Array.from({ length: n }, (_, i) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i + 1, 12)));
/** The next Friday and Saturday there's still time to look forward to */
export function firstEvenings(now: Date): [string, string] {
  const all = eveningsFrom(now), on = (d: number, from: number) => all.findIndex((k, i) => i >= from && dayOf(k).getDay() === d), fri = on(5, 1), sat = on(6, 1);
  return ([all[Math.min(fri, sat)], all[Math.max(fri, sat)]] as [string, string]);
}
export const HOURS = [11, 15, 18, 19, 20, 21] as const;

// ---------- What's sealed ----------
/** What whoever asks has put in it */
export interface Ask extends Choice { by: string; to: string; days: [string, string]; hour: number }
/** What the other one tapped: 0 or 1 for each question, and another evening if they'd rather */
export interface Picks { p: (0 | 1)[]; day?: string }
const has = <T extends string>(all: readonly T[], v: unknown): v is T => typeof v === 'string' && (all as readonly string[]).includes(v);
const pair = <T extends string>(all: readonly T[], v: unknown, or: [T, T]): [T, T] => (Array.isArray(v) && has(all, v[0]) && has(all, v[1]) && v[0] !== v[1] ? [v[0], v[1]] : or);
/** Whatever comes out of a link is read as if a stranger had written it. Null: it isn't one of ours. */
export function askFrom(x: any): Ask | null {
  const by = nameFrom(typeof x?.by === 'string' ? x.by : ''), to = nameFrom(typeof x?.to === 'string' ? x.to : '');
  if (!by || !to || !isDay(x?.days?.[0]) || !isDay(x?.days?.[1]) || x.days[0] === x.days[1]) return null;
  const c = firstChoice('US'); return { by, to, days: [x.days[0], x.days[1]], hour: Number.isInteger(x.hour) && x.hour >= 7 && x.hour <= 23 ? x.hour : 19, eat: pair(eats, x.eat, c.eat), after: pair(afters, x.after, c.after) };
}
export function picksFrom(x: any): Picks | null {
  if (!Array.isArray(x?.p) || x.p.length > 3 || x.p.some((v: unknown) => v !== 0 && v !== 1)) return null;
  return { p: [...x.p], ...(isDay(x.day) ? { day: x.day } : {}) };
}
export const evening = (a: Ask, p: Picks | null): string => p?.day ?? a.days[p?.p[2] ?? 0];

const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const newKey = (): string => b64(crypto.getRandomValues(new Uint8Array(16)));
const lock = (key: string) => crypto.subtle.importKey('raw', unb64(key), 'AES-GCM', false, ['encrypt', 'decrypt']);
/** `what` is part of the seal, so picks can't be passed off as an ask */
export async function seal(x: object, key: string, what: 'ask' | 'picks'): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12)), shut = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(what) }, await lock(key), enc.encode(JSON.stringify(x))));
  const all = new Uint8Array(12 + shut.length); all.set(iv); all.set(shut, 12); return b64(all);
}
export async function unseal(s: string | null | undefined, key: string, what: 'ask' | 'picks'): Promise<any> {
  if (!s) return null;
  try { const b = unb64(s); return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: enc.encode(what) }, await lock(key), b.slice(12)))); } catch { return null; }
}

/** belluh.com/quiz#ab3dk9xmq2vz.Zk3...: which one, then the key */
export const askHash = (id: string, key: string, owner?: string): string => `#${id}.${key}${owner ? `.${owner}` : ''}`;
/** With a third part it's the sender's own, from their calendar: it opens what they sent on any phone */
export function askIn(hash: string): { id: string; key: string; owner?: string } | null {
  const [id, key, owner] = hash.replace(/^#/, '').split('.');
  return /^[a-z2-9]{12}$/.test(id ?? '') && /^[\w-]{22}$/.test(key ?? '') ? { id, key, ...(/^[a-z2-9]{32}$/.test(owner ?? '') ? { owner } : {}) } : null;
}

/** "Ramen, then a long walk": the second one follows a comma, so its first letter is a small one, except in German */
export const small = (s: string, lang: string): string => (lang === 'de' || /^\p{Lu}{2}/u.test(s) ? s : s.charAt(0).toLocaleLowerCase() + s.slice(1));

/** The evening as a file any calendar opens. The link is in it, for the question that comes after (docs/plot-twist.md, "Again?"). */
export function calendarFile(x: { id: string; day: string; hour: number; title: string; note: string }): string {
  const at = (h: number) => { const d = dayOf(x.day); d.setHours(h, 0, 0, 0); return `${dayKey(d).replace(/-/g, '')}T${two(d.getHours())}0000`; }, text = (s: string) => s.replace(/([\\,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
  const now = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Belluh//Plot Twist//EN', 'BEGIN:VEVENT', `UID:${x.id}@belluh.com`, `DTSTAMP:${now}`, `DTSTART:${at(x.hour)}`, `DTEND:${at(x.hour + 3)}`, `SUMMARY:${text(x.title)}`, `DESCRIPTION:${text(x.note)}`, 'BEGIN:VALARM', 'TRIGGER:-PT3H', 'ACTION:DISPLAY', `DESCRIPTION:${text(x.title)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
