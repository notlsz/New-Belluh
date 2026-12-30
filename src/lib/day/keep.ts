// What this browser remembers of docs/day.md: their day 1, whom they've asked and what came of it, their table on day 999,999, and the ones they're going to.
import { canBe } from './count.ts';
import { keepDayOne } from '../dayOne.ts';
import type { Book, Envelope, List, Why } from './link.ts';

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

/** A list this phone is on or has begun: `owner` shows that it's theirs, `mine` the numbers of those it put there */
export interface Kept extends List { owner?: string; mine: { n: number; key: string }[]; at: number }
const LISTS = 'belluh_day_lists', LETTERS_ = 'belluh_day_letters', PLACE = 'belluh_place';
export const lists = (): Kept[] => { const a = read(LISTS); return (Array.isArray(a) ? a : []).filter((x: Kept) => typeof x?.id === 'string' && typeof x.key === 'string' && Array.isArray(x.mine)); };
export const keepList = (x: Kept) => write(LISTS, [x, ...lists().filter(y => y.id !== x.id)].slice(0, 20));
export const dropList = (id: string) => write(LISTS, lists().filter(y => y.id !== id));

/** A book: the two of them's own when `owner` is there, and what this phone has written in it */
export interface Shelf extends Book { owner?: string; mine: { n: number; key: string; on: string | null; /** Written by somebody who's there without their other half: nothing asks them who's ahead of the two of them */ solo?: true }[]; at: number }
const BOOKS = 'belluh_day_books';
export const books = (): Shelf[] => { const a = read(BOOKS); return (Array.isArray(a) ? a : []).filter((x: Shelf) => ['id', 'key', 'a', 'b', 'd'].every(k => typeof (x as any)?.[k] === 'string') && canBe(x.d) && Array.isArray(x.mine)); };
export const keepBook = (x: Shelf) => write(BOOKS, [x, ...books().filter(y => y.id !== x.id)].slice(0, 30));
export const dropBook = (id: string) => write(BOOKS, books().filter(y => y.id !== id));
export const ourBook = (): (Shelf & { owner: string }) | null => (books().find(x => x.owner) as (Shelf & { owner: string }) | undefined) ?? null;

/** A letter this phone has sealed. What it says isn't kept: only that it's there, and what it takes to take it back. */
export interface Sent extends Envelope { mine: string; at: number }
export const letters = (): Sent[] => { const a = read(LETTERS_); return (Array.isArray(a) ? a : []).filter((x: Sent) => typeof x?.id === 'string' && typeof x.key === 'string' && typeof x.mine === 'string'); };
export const keepLetter = (x: Sent) => write(LETTERS_, [x, ...letters().filter(y => y.id !== x.id)].slice(0, 40));
export const dropLetter = (id: string) => write(LETTERS_, letters().filter(y => y.id !== id));

/** The place whose poster they came from. It goes along to signing up: the first hundred couples there have Duo for good (App.tsx). `mine` is this phone's one say there. */
export interface Came { code: string; name: string; mine: string; at: number }
/** For 60 days (the privacy policy says so); after that it's forgotten here, too */
export const cameFrom = (now = Date.now()): Came | null => { const x = read(PLACE); if (!x || typeof x.code !== 'string' || typeof x.name !== 'string' || typeof x.mine !== 'string') return null; if (!(now - Number(x.at) < 60 * 86_400_000)) { write(PLACE, null); return null; } return x; };
export const keepCame = (x: Came | null) => write(PLACE, x);
