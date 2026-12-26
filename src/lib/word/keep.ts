// What this browser remembers of Don't say it (docs/dont-say-it.md): which words it has seen, how often it said them, the tables it sits at with the
// number that shows which seat is its own, and what goes along into Belluh once there is one.
import type { Slip, Table } from './table.ts';

const read = (k: string): any => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const write = (k: string, v: unknown) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch { /* storage off: it lasts as long as the page is open */ } };
const DAYS = 'belluh_word', TABLES = 'belluh_tables', HERE = 'belluh_table_here', HELD = 'belluh_word_held', SHOWN = 'belluh_word_shown';

/** A day somebody had the word for themselves: when they looked, and every time they owned up */
export interface Alone { at: number; said: number[] }
export const alone = (day: string): Alone | null => { const x = read(DAYS)?.[day]; return x && Number.isFinite(x.at) ? { at: x.at, said: Array.isArray(x.said) ? x.said.filter(Number.isFinite) : [] } : null; };
export const keepAlone = (day: string, x: Alone) => write(DAYS, Object.fromEntries([[day, x], ...Object.entries(read(DAYS) ?? {}).filter(([k]) => k !== day)].sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 14)));
/** The last day before this one they played by themselves */
export const lastAlone = (before: string): { day: string; x: Alone } | null => { const day = Object.keys(read(DAYS) ?? {}).filter(d => d < before).sort().pop(), x = day ? alone(day) : null; return day && x ? { day, x } : null; };

/** A table this browser sits at. `mine` shows which seat is its own; whoever set the table has it as well. */
export interface Sat { id: string; key: string; mine: string; own: boolean; two: boolean; me: string; them: string; at: number; /** Which seat, for whoever didn't set the table: that's seat 1 */ n?: number; /** From inside Belluh: whoever says yes is let in there too */ inside?: boolean }
const LIFE = 30 * 86_400_000;
export const sat = (): Sat[] => { const a = read(TABLES); return Array.isArray(a) ? a.filter(x => ['id', 'key', 'mine', 'me'].every(k => typeof x?.[k] === 'string') && Date.now() - x.at < LIFE) : []; };
export const keepSat = (s: Omit<Sat, 'at'>) => write(TABLES, [{ ...s, at: Date.now() }, ...sat().filter(x => x.id !== s.id)].slice(0, 12));
export const dropSat = (id: string) => { const left = sat().filter(x => x.id !== id); write(TABLES, left.length ? left : null); };
export const satAt = (id: string): Sat | null => sat().find(x => x.id === id) ?? null;

/** One phone in the middle: the whole table is here and nowhere else */
export const here = (): Table | null => { const t = read(HERE); return t && Array.isArray(t.seats) && t.seats.length && Array.isArray(t.slips) ? t : null; };
export const keepHere = (t: Table | null) => write(HERE, t && { ...t, slips: t.slips.slice(-400) });

/** What's been shown already: that somebody was caught, or how a day ended */
export const shown = (what: string): boolean => (read(SHOWN) ?? []).includes?.(what) === true;
export const keepShown = (what: string) => { if (!shown(what)) write(SHOWN, [what, ...(read(SHOWN) ?? [])].slice(0, 120)); };

/** What they said to each other, on its way into their Belluh. `mine`: whoever holds this phone said it. */
export interface Held { id: string; /** What opens the link, so the way in can be left behind it */ key?: string; list: string; me: string; them: string; slips: { k: string; day: string; mine: boolean; own: boolean; quote: string; plea: Slip['plea']; at: number }[] }
export const hold = (h: Held) => write(HELD, h);
export const held = (): Held | null => { const h = read(HELD); return h && typeof h.id === 'string' && typeof h.me === 'string' && typeof h.them === 'string' && Array.isArray(h.slips) ? h : null; };
export const dropHeld = () => write(HELD, null);

const OFF = 'belluh_word_off';
/** How many days in a row a couple has put the card off: after a few it isn't dealt every day any more, unless the other one plays */
export const putOff = (): number => { const x = read(OFF); return Array.isArray(x) ? x.length : 0; };
export const keepOff = (day: string | null) => { const x = read(OFF), all: string[] = Array.isArray(x) ? x : []; write(OFF, day === null ? null : [day, ...all.filter(d => d !== day)].slice(0, 30)); };
