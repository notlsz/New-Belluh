// One deck a day for the two of you: which cards are in it, in which order, and what day it is of the two of you.
// The gestures are the ones people learned finding each other; the difference is that this deck ends. Pure, unit-tested
// (tests/deck.test.ts); the cards are drawn in src/components/deck.

export type Tone = 'sky' | 'rose' | 'butter' | 'peach' | 'mint' | 'lilac' | 'paper';
/** The solid color behind each card, and the ink that reads on white and on it */
export const TONES: Record<Tone, { bg: string; ink: string; soft: string }> = {
  sky: { bg: '#cfe9f3', ink: '#2b6c84', soft: '#e6f4f9' },
  rose: { bg: '#fbd5ea', ink: '#a4317c', soft: '#fdeaf5' },
  butter: { bg: '#fde9a9', ink: '#876300', soft: '#fff5d3' },
  peach: { bg: '#ffd9c7', ink: '#9b4722', soft: '#ffece2' },
  mint: { bg: '#cdeedb', ink: '#227049', soft: '#e5f7ed' },
  lilac: { bg: '#e2dafc', ink: '#5f45ab', soft: '#f0ebfe' },
  paper: { bg: '#f3f6f8', ink: '#475569', soft: '#ffffff' },
};

/** The ground of a screen, and what's written on it: the color somebody wears (src/lib/wear.ts), else the card's own */
export const ground = (t: Tone): string => `var(--own, ${TONES[t].bg})`;
export const groundSoft = (t: Tone): string => `var(--own-soft, ${TONES[t].soft})`;
export const groundInk = (t: Tone): string => `var(--own-ink, ${TONES[t].ink})`;

// ---------- What day it is ----------

const atNoon = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
/** Day 1 is the day itself, the way couples count it in Seoul and Tokyo. Null when the date is missing or still to come. */
export function dayNumber(one: Date | null | undefined, now = new Date()): number | null {
  if (!one || Number.isNaN(one.getTime())) return null;
  const n = Math.round((atNoon(now) - atNoon(one)) / 86_400_000) + 1;
  return n >= 1 && n < 36_600 ? n : null;
}
/** The days worth a card of their own: every hundredth in the first year, the ones couples in Korea and Japan mark, each
 *  year, and every thousandth after */
export const isBigDay = (n: number): boolean => n === 100 || n === 200 || n === 300 || n === 500 || (n > 0 && n % 1000 === 0);
/** The next one, however far off */
export function nextBigDay(n: number): { day: number; days: number } { let d = 1; while (!isBigDay(n + d)) d++; return { day: n + d, days: d }; }
/** The next one, when it's close enough to look forward to */
export function bigDaySoon(n: number, within = 10): { day: number; days: number } | null {
  for (let d = 1; d <= within; d++) if (isBigDay(n + d)) return { day: n + d, days: d };
  return null;
}
/** "2025-11-08" on this person's own calendar */
export const localDate = (v: unknown): Date | null => {
  const m = typeof v === 'string' ? /^(\d{4})-(\d{2})-(\d{2})/.exec(v) : null;
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getFullYear() > 1900 && d.getMonth() === +m[2] - 1 ? d : null;
};
export const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Day 1 of the two of them, from the dates either has saved: the day they met (or matched), else the earliest one there is */
export function dayOneOf(facts: string | null | undefined): Date | null {
  try {
    const f = JSON.parse(facts || '{}') as Record<string, unknown>, met = localDate(f.firstMet);
    if (met) return met;
    const rest = [f.firstDate, f.anniversary, f.firstKiss].map(localDate).filter((d): d is Date => !!d);
    return rest.length ? new Date(Math.min(...rest.map(Number))) : null;
  } catch { return null; }
}
/** The same facts with day 1 (and how they met) in them; everything else they saved stays */
export function withDayOne(facts: string | null | undefined, one: Date | null, met: string | null = null): string {
  let f: Record<string, unknown> = {};
  try { const x = JSON.parse(facts || '{}'); if (x && typeof x === 'object' && !Array.isArray(x)) f = x; } catch { /* starts fresh */ }
  return JSON.stringify({ ...f, ...(one ? { firstMet: dateKey(one) } : {}), ...(met ? { met } : {}) });
}

/** Their table on day 999,999 (docs/day.md): the number that shows it's theirs, and the key the names on it are sealed with. It's with their other facts, so both phones have the same one. */
export function dinnerOf(facts: string | null | undefined): { owner: string; key: string } | null { try { const x = JSON.parse(facts || '{}')?.dinner; return typeof x?.owner === 'string' && /^[a-z2-9]{32}$/.test(x.owner) && /^[\w-]{22}$/.test(x.key ?? '') ? { owner: x.owner, key: x.key } : null; } catch { return null; } }
export function withDinner(facts: string | null | undefined, t: { owner: string; key: string }): string { let f: Record<string, unknown> = {}; try { const x = JSON.parse(facts || '{}'); if (x && typeof x === 'object' && !Array.isArray(x)) f = x; } catch { /* starts fresh */ } return JSON.stringify({ ...f, dinner: { owner: t.owner, key: t.key } }); }

const dayIndex = (now: Date) => Math.floor(atNoon(now) / 86_400_000);
/** The same number for n days in a row: part of a card's name when "Later" should mean longer than until tomorrow */
export const period = (n: number, now = new Date()) => Math.floor(dayIndex(now) / n);

// ---------- What's in today's deck ----------

/** One thing a day that both of them do and neither sees until they have: the portrait, the five picks, the question, in turn, the same for both. The word runs all
 *  day beside it, the kiss is at the end of it, and what isn't today's can still be played from there (docs/kiss.md, "One day"). */
export type Round = 'draw' | 'jinx' | 'question';
export const ROUNDS: readonly Round[] = ['draw', 'jinx', 'question'];
export const roundOf = (now = new Date()): Round => ROUNDS[dayIndex(now) % ROUNDS.length];

/** What's been swiped: `has` is anything to leave out now, `today` is what went today, in order */
export interface Seen { has: (id: string) => boolean; today: readonly string[] }
export const LINES_A_DAY = 3;

export interface DeckEntry { id: string; userId: string; content: string; timestamp: Date; isPrivate: boolean; isLiked?: boolean; mediaUrl?: string; prompt?: string }
const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
/** The line worth putting on a card: the first sentence or two, never cut inside a word */
export function lineOf(text: string, max = 150): string {
  const t = clean(text);
  if (t.length <= max) return t;
  const stop = [...t.slice(0, max).matchAll(/[.!?。！？…]["'”’」]?(?=\s|$|[^\s\w])/g)].map(m => m.index! + m[0].length).filter(i => i >= 24).pop();
  if (stop) return t.slice(0, stop);
  const cut = t.slice(0, max), sp = cut.lastIndexOf(' ');
  return `${(sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[,;:、，]$/, '')}…`;
}

/** What they wrote and shared lately that you haven't loved or been shown: the newest first */
export function newLines<T extends DeckEntry>(entries: T[], me: string, seen: Seen, hide: string | null, now = new Date()): T[] {
  const left = LINES_A_DAY - seen.today.filter(id => id.startsWith('line:')).length;
  return left <= 0 ? [] : entries
    .filter(e => e.userId !== me && !e.isPrivate && !e.isLiked && e.id !== hide && !seen.has(`line:${e.id}`) && now.getTime() - e.timestamp.getTime() < 14 * 86_400_000 && (clean(e.content).length >= 3 || !!e.mediaUrl))
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()).slice(0, left);
}

/** Your own line that they've loved since you last looked, one a day */
export function lovedLine<T extends DeckEntry>(entries: T[], me: string, seen: Seen, now = new Date()): T | null {
  if (seen.today.some(id => id.startsWith('loved:'))) return null;
  return entries.filter(e => e.userId === me && !e.isPrivate && e.isLiked && !seen.has(`loved:${e.id}`) && now.getTime() - e.timestamp.getTime() < 14 * 86_400_000 && clean(e.content).length >= 3)
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())[0] ?? null;
}

/** Something the two of you share from before last month, the same for both of you all day: today's date in another year
 *  if there is one, else each in its turn and none more than once a month (so with only a few, some days have none) */
export function memoryOf<T extends DeckEntry>(entries: T[], now = new Date()): T | null {
  const old = entries.filter(e => !e.isPrivate && now.getTime() - e.timestamp.getTime() > 27 * 86_400_000 && (clean(e.content).length >= 12 || !!e.mediaUrl))
    .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime() || (a.id < b.id ? -1 : 1));
  const today = old.filter(e => e.timestamp.getMonth() === now.getMonth() && e.timestamp.getDate() === now.getDate());
  if (today.length) return today.find(e => e.mediaUrl) ?? today[0];
  return old[(dayIndex(now) * 7919) % Math.max(30, old.length)] ?? null;
}

/** Enough for two minutes. What asks something of you comes first, what only looks back comes last. */
export const DECK_MAX = 6;
export type CardKind = 'kiss' | 'letter' | 'waited' | 'back' | 'seat' | 'miss' | 'settle' | 'word' | 'draw' | 'drawme' | 'drawn' | 'color' | 'jinx' | 'jinxed' | 'crush' | 'safe' | 'reply' | 'day' | 'after' | 'wrote' | 'tonight' | 'evening' | 'keep' | 'season' | 'offer' | 'halfnews' | 'half' | 'dayone' | 'loved' | 'line' | 'both' | 'question' | 'plan' | 'bella' | 'week' | 'story' | 'memory';
// When both phones have just said "now", that's before anything. The word of the day is dealt first: from the moment both have seen it, it counts. A drawing of theirs that's waiting under its cloth comes before
// everything else; the one nobody has begun comes after the evening. A letter somebody wrote for today, maybe years ago, comes before all of it, and so does a line out of their book. A day come round again is only today's, so it comes before what can be asked on any other.
const ORDER: CardKind[] = ['kiss', 'letter', 'waited', 'back', 'seat', 'word', 'settle', 'reply', 'day', 'drawn', 'drawme', 'after', 'wrote', 'halfnews', 'tonight', 'evening', 'keep', 'season', 'offer', 'draw', 'plan', 'bella', 'jinxed', 'both', 'loved', 'line', 'question', 'jinx', 'miss', 'safe', 'memory', 'week', 'dayone', 'half', 'color', 'crush', 'story'];
/** The kiss is dealt twice in a life: when both phones have just said "now" (its id is the day's), and this once, to two who never have */
export const FIRST_KISS = 'kiss:first';
export interface Card { id: string; kind: CardKind; tone: Tone }
const TONE: Record<CardKind, Tone> = { kiss: 'rose', letter: 'rose', waited: 'butter', back: 'mint', seat: 'sky', miss: 'butter', settle: 'mint', word: 'butter', draw: 'rose', drawme: 'rose', drawn: 'rose', color: 'peach', jinx: 'lilac', jinxed: 'butter', crush: 'mint', safe: 'butter', reply: 'mint', day: 'rose', after: 'rose', wrote: 'rose', tonight: 'sky', evening: 'sky', keep: 'rose', season: 'rose', offer: 'sky', halfnews: 'butter', half: 'sky', dayone: 'rose', loved: 'rose', line: 'rose', both: 'butter', question: 'butter', plan: 'mint', bella: 'mint', week: 'lilac', story: 'peach', memory: 'peach' };
/** These come whatever else there was today: somebody's waiting for an answer, it's what they've been waiting for, or it's only now ("call his mom") */
const COMES: ReadonlySet<CardKind> = new Set(['kiss', 'letter', 'waited', 'back', 'seat', 'word', 'settle', 'reply', 'day', 'drawn', 'drawme', 'after', 'wrote', 'halfnews', 'tonight', 'evening', 'keep', 'plan', 'bella', 'jinxed', 'both']);
/** Six a day and no more, the ones that are done included, so the day really does end; what there's no room for comes tomorrow */
export function deckOf(has: { kind: CardKind; id: string }[], seen: Pick<Seen, 'has' | 'today'>): Card[] {
  const rank = (k: CardKind) => ORDER.indexOf(k); let room = DECK_MAX - seen.today.filter(id => id.includes(':')).length;
  return has.filter(c => !seen.has(c.id)).map((c, i) => ({ ...c, i })).sort((a, b) => rank(a.kind) - rank(b.kind) || a.i - b.i).filter(c => COMES.has(c.kind) || room-- > 0).slice(0, DECK_MAX).map(({ id, kind }) => ({ id, kind, tone: TONE[kind] }));
}

// ---------- Remembering what's been dealt with ----------

const KEY = 'belluh_deck';
/** Swiped once is enough for these; the rest comes back tomorrow if it still matters */
const EVER = /^(?:(?:back|drawn|line|loved|day|wrote|story|offer|half|dayone|keep|season|color|jinxed|crush|seat|letter:new):|kiss:first$)/;
interface Kept { day: string; today: string[]; ever: string[] }
type Store = Pick<Storage, 'getItem' | 'setItem'> | null;
const box = (): Store => { try { return globalThis.localStorage ?? null; } catch { return null; } };
function kept(me: string, now: Date, store: Store): Kept {
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  try {
    const s = JSON.parse(store?.getItem(`${KEY}:${me}`) ?? '{}') as Partial<Kept>, day = dateKey(now);
    return { day, today: s.day === day ? list(s.today) : [], ever: list(s.ever) };
  } catch { return { day: dateKey(now), today: [], ever: [] }; }
}
const seenOf = (k: Kept): Seen => { const all = new Set([...k.ever, ...k.today]); return { has: id => all.has(id), today: k.today }; };
const save = (me: string, k: Kept, store: Store): Seen => { try { store?.setItem(`${KEY}:${me}`, JSON.stringify(k)); } catch { /* storage off: it comes again next time */ } return seenOf(k); };
/** On this device only: for good (a line you've read) or for today (a question you left for later) */
export const readSeen = (me: string, now = new Date(), store = box()): Seen => seenOf(kept(me, now, store));
export function keepSeen(me: string, id: string, now = new Date(), store = box()): Seen {
  const k = kept(me, now, store);
  return save(me, { day: k.day, today: [...k.today.filter(x => x !== id), id], ever: EVER.test(id) ? [id, ...k.ever.filter(x => x !== id)].slice(0, 400) : k.ever }, store);
}
/** A card back in the deck: the last one, or (with no id) everything from today */
export function unsee(me: string, id: string | null, now = new Date(), store = box()): Seen {
  const k = kept(me, now, store), back = id ? [id] : k.today;
  return save(me, { day: k.day, today: k.today.filter(x => !back.includes(x)), ever: k.ever.filter(x => !back.includes(x)) }, store);
}
