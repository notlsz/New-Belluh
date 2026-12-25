// What Belluh's server is asked for Plot Twist (supabase/functions/belluh-ask): to carry something sealed from one phone to another, and to say
// how it's going. It can't open what it carries.
import { supabaseUrl } from '../supabaseUrl.ts';

const at = `${supabaseUrl}/functions/v1/belluh-ask`;
/** `status` 0: it couldn't be reached. 404: there's no such thing, or not any more. 409: it was answered already. 429: too many. */
export interface Reply<T> { status: number; data: T | null }
async function ask<T>(what: string, body: object): Promise<Reply<T>> {
  try { const r = await fetch(at, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ do: what, ...body }), keepalive: true }); return { status: r.status, data: await r.json().catch(() => null) }; } catch { return { status: 0, data: null }; }
}
export type Answer = 'yes' | 'no' | null;
export type Again = 'said' | 'both' | null;
export interface Got { sealed: string | null; picks: string | null; step: number; answer: Answer; live: boolean; again?: Again }
export interface Seen { sealed?: string | null; opened: string | null; here: boolean; step: number; maybes: number; picks: string | null; answer: Answer; again?: Again }

/** Whether a quiz brought them here, for counting how it spreads. Nothing about whose. */
const FROM = 'belluh_ask_from';
export const cameByQuiz = () => { try { sessionStorage.setItem(FROM, '1'); } catch { /* storage off: it isn't counted */ } };
const by = () => { try { return sessionStorage.getItem(FROM) === '1'; } catch { return false; } };

export const asks = {
  leave: (sealed: string, lang: string) => ask<{ id: string; owner: string }>('leave', { sealed, lang, via: by() }),
  open: (id: string) => ask<Got>('open', { id }),
  step: (id: string, step: number, maybes: number, picks?: string) => ask<{ live: boolean }>('step', { id, step, maybes, picks }),
  say: (id: string, yes: boolean, picks?: string) => ask<{ answer: Answer }>('say', { id, yes, picks }),
  /** `full`: with what was sealed, for a phone that didn't make it */
  look: (id: string, owner: string, full = false) => ask<Seen>('look', { id, owner, full }),
  again: (id: string, yes: boolean, owner?: string) => ask<{ again: Again }>('again', { id, yes, owner }),
  drop: (id: string, owner: string) => ask<{ ok: true }>('drop', { id, owner }),
};
/** When to look again: right away while they're playing, now and then while it's still unopened */
export const nextLook = (s: Seen | null, waited: number): number => (s?.here ? 1300 : s?.opened ? 3000 : Math.min(3000 + waited / 12, 20_000));
