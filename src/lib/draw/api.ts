// What Belluh's server is asked for Draw me (supabase/functions/belluh-draw): to carry something sealed from one phone to another, and to say how
// it's going. It can't open what it carries.
import { supabaseUrl } from '../supabaseUrl.ts';

const at = `${supabaseUrl}/functions/v1/belluh-draw`;
/** `status` 0: it couldn't be reached. 404: there's no such thing, or not any more. 409: that was done already. 429: too many. */
export interface Reply<T> { status: number; data: T | null }
async function ask<T>(what: string, body: object): Promise<Reply<T>> {
  try { const r = await fetch(at, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ do: what, ...body }) }); return { status: r.status, data: await r.json().catch(() => null) }; } catch { return { status: 0, data: null }; }
}
/** For two. `first` and `answer` come only once both have drawn; `paid`: [for the first one, for the answer] */
export interface Pair { card: string; done: boolean; first?: string; answer?: string; paid: [string | null, string | null]; invite?: string | null }
export interface Seen { opened: string | null; here: boolean; step: number; done: boolean; answer?: string; first?: string; card?: string; paid: [string | null, string | null]; invite?: string | null }
/** On a wall. `hung`: null while it's still under its cloth */
export interface Hung { n: number; sealed: string; hung: boolean | null }
export interface Wall { card: string; all: number; full: boolean; works: Hung[] }

const FROM = 'belluh_draw_from';
/** Whether somebody's drawing brought them here, for counting how it spreads. Nothing about whose. */
export const cameByDraw = () => { try { sessionStorage.setItem(FROM, '1'); } catch { /* storage off: it isn't counted */ } };
const via = () => { try { return sessionStorage.getItem(FROM) === '1'; } catch { return false; } };

export const draws = {
  leave: (kind: 'two' | 'many', card: string, work: string | null, lang: string) => ask<{ id: string; owner: string }>('leave', { kind, card, work, lang, via: via() }),
  open: (id: string) => ask<Pair>('open', { id }),
  start: (id: string) => ask<{ ok: true }>('start', { id }),
  answer: (id: string, work: string) => ask<{ first: string; answer: string }>('answer', { id, work }),
  /** `full`: with what the sender sealed, for a phone that didn't make it */
  look: (id: string, owner: string, full = false) => ask<Seen>('look', { id, owner, full }),
  pay: (id: string, sealed: string, owner?: string) => ask<{ ok: true }>('pay', { id, sealed, owner }),
  /** The way into the Belluh one of the two has now, left for the other one behind the same link */
  invite: (id: string, sealed: string) => ask<{ ok: true }>('invite', { id, sealed }),
  wall: (id: string, x: { owner?: string; mine?: string } = {}) => ask<Wall>('wall', { id, ...x }),
  add: (id: string, work: string) => ask<{ n: number; mine: string }>('add', { id, work, via: via() }),
  hang: (id: string, owner: string, n: number, yes: boolean) => ask<{ ok: true }>('hang', { id, owner, n, yes }),
  drop: (id: string, owner: string) => ask<{ ok: true }>('drop', { id, owner }),
};
/** When to look again: often while they're drawing, less and less while nobody comes, and not at all while nobody's looking at this page */
export const nextLook = (s: Pick<Seen, 'here' | 'opened' | 'step'> | null, waited: number): number => (s?.here ? (s.step ? 1600 : 2500) : s?.opened ? Math.min(5000 + waited / 20, 30_000) : Math.min(3500 + waited / 10, 45_000));
