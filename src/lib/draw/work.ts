// A work for the museum (docs/draw-me.md): the drawing, what the plaque says, who's in it and who made it. Everything here is read as if a stranger
// had written it, because behind a link that's true. Pure, so it's tested (tests/draw.test.ts).
import { nameFrom } from '../invite.ts';
import { seal as shut, unseal } from '../ask/quiz.ts';
import { noteOf, pack, unpack, type Drawing, type Said } from './ink.ts';

export interface Work { drawing: Drawing; /** What they always say: the title */ quote: string; muse: string; artist: string; tries: number; /** On the artist's clock */ hour: number }
export const QUOTE = 60, PRICES = 8;
/** Something said out loud: short, on one line, and never an address to go to */
export function quoteFrom(raw: unknown): string {
  if (typeof raw !== 'string') return ''; const s = raw.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').replace(/^[\s"“”„«»「」『』‘]+|[\s"“”«»「」『』]+$/g, '').trim();
  return /https?:|www\.|[\w-]\.(com|net|org|io|app|xyz|ru|cn|co|me|link|site|top|info|gg|tv)\b|@\w|\d{6,}/i.test(s) ? '' : [...s].slice(0, QUOTE).join('');
}
export const workOut = (w: Work): object => ({ i: pack(w.drawing), q: w.quote, m: w.muse, a: w.artist, n: w.tries, h: w.hour });
const whole = (v: unknown, a: number, b: number, or: number) => (Number.isInteger(v) && (v as number) >= a && (v as number) <= b ? (v as number) : or);
export function workFrom(x: any): Work | null {
  const drawing = unpack(x?.i), muse = nameFrom(typeof x?.m === 'string' ? x.m : ''), artist = nameFrom(typeof x?.a === 'string' ? x.a : ''); if (!drawing || !muse || !artist) return null;
  return { drawing, quote: quoteFrom(x.q), muse, artist, tries: whole(x.n, 1, 99, 1), hour: whole(x.h, 0, 23, 12) };
}
export const noteFor = (w: Work): Said => noteOf(w.drawing, { tries: w.tries, hour: w.hour });
export const priceFrom = (v: unknown): number | null => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < PRICES ? (v as number) : null);

/** For what never goes through a server, like a phone handed across the table */
export const madeUpId = (): string => { const a = 'abcdefghijkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(12)); return [...r].map(x => a[x % a.length]).join(''); };

/** `what` is part of the seal, so one thing can't be passed off as another */
export type Sealed = 'card' | 'work' | 'paid' | 'invite';
export const seal = (x: object, key: string, what: Sealed): Promise<string> => shut(x, key, what);
export const open = (s: string | null | undefined, key: string, what: Sealed): Promise<any> => unseal(s, key, what);
export { askHash as hashOf, askIn as hashIn, newKey } from '../ask/quiz.ts';

/** The two rooms: whoever began is rose, whoever answers is blue, as in Belluh's own dragonfly */
export interface Room { bg: string; deep: string; paper: string; frame: string; cloth: string }
export const ROOMS: readonly [Room, Room] = [
  { bg: '#fbd5ea', deep: '#ffa9c8', paper: '#fff7fb', frame: '#ff9dbb', cloth: '#f0668f' }, { bg: '#cadef9', deep: '#97c1f7', paper: '#f6faff', frame: '#8fbdf5', cloth: '#5b91e3' },
];
/** On a wall everybody's frame is another color */
export const WALL: readonly Room[] = [ROOMS[0], { bg: '#fde9a9', deep: '#ffd35c', paper: '#fffbef', frame: '#ffcf5e', cloth: '#eda62b' }, ROOMS[1], { bg: '#cdeedb', deep: '#8fdcb0', paper: '#f5fdf8', frame: '#83d5a6', cloth: '#46b07a' }, { bg: '#dfd5fc', deep: '#bda6fb', paper: '#faf7ff', frame: '#b9a0f8', cloth: '#8f6fe8' }, { bg: '#ffd9c7', deep: '#ffb08e', paper: '#fff8f4', frame: '#ffab88', cloth: '#ef7c52' }];
