// What this browser remembers of docs/day.md: their day 1, whom they've asked and what came of it, their table on day 999,999, and the ones they're going to.
import { canBe } from './count.ts';
import { keepDayOne } from '../dayOne.ts';
import type { Why } from './link.ts';

const read = (k: string): any => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const write = (k: string, v: unknown) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch { /* storage off: it lasts as long as the page is open */ } };
const OWN = 'belluh_day', ASKED = 'belluh_day_asked', TABLE = 'belluh_day_table', GOING = 'belluh_day_going';

export interface Own { d: string; w: Why | null }
export const own = (): Own | null => { const x = read(OWN); return x && canBe(x.d) ? { d: x.d, w: x.w ?? null } : null; };
/** It goes along to signing up as well (src/lib/dayOne.ts) */
export const keepOwn = (x: Own | null) => { write(OWN, x); if (x) keepDayOne(x.d); };

/** Somebody they've asked. `shut` is both answers, once there are two. */
export interface Asked { id: string; key: string; me: string; them: string; d: string; w: Why | null; at: number; shut?: string; seen?: boolean }
export const asked = (): Asked[] => { const a = read(ASKED); return Array.isArray(a) ? a.filter(x => typeof x?.id === 'string' && typeof x.key === 'string' && Date.now() - x.at < 60 * 86_400_000) : []; };
export const keepAsked = (x: Asked) => write(ASKED, [x, ...asked().filter(y => y.id !== x.id)].slice(0, 6));

/** The table on their day 999,999. `owner` shows that it's theirs. */
export interface Table { owner: string; id: string; key: string; a: string; b: string; d: string }
export const table = (): Table | null => { const x = read(TABLE); return x && ['owner', 'id', 'key', 'a', 'b'].every(k => typeof x[k] === 'string') && canBe(x.d) ? x : null; };
export const keepTable = (x: Table | null) => write(TABLE, x);

/** Where they've said they'll be */
export interface Going { id: string; mine: string; n: number; name: string; brings: number }
export const goingTo = (id: string): Going | null => { const a = read(GOING); return (Array.isArray(a) ? a : []).find((x: Going) => x?.id === id && typeof x.mine === 'string') ?? null; };
export const keepGoing = (x: Going) => { const a = read(GOING); write(GOING, [x, ...(Array.isArray(a) ? a : []).filter((y: Going) => y?.id !== x.id)].slice(0, 40)); };
export const dropGoing = (id: string) => { const a = read(GOING); write(GOING, (Array.isArray(a) ? a : []).filter((y: Going) => y?.id !== id)); };
