// The server of Don't say it is the database itself (supabase/migrations/20261228010000_word.sql): it says who sits where and that somebody slipped,
// and can't read a name or a line. Calls to it aren't counted the way a function's are, so a party can look every few seconds.
import { supabaseKey, supabaseUrl } from '../supabaseUrl.ts';
import { rawFrom, type Raw } from './table.ts';

/** `status` 0: it couldn't be reached. `data` null with 200: there's no such thing, or not any more. */
export interface Reply<T> { status: number; data: T | null }
async function ask<T>(fn: string, args: object, off?: AbortSignal): Promise<Reply<T>> {
  try { const r = await fetch(`${supabaseUrl}/rest/v1/rpc/word_${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: supabaseKey }, body: JSON.stringify(args), signal: off, keepalive: true }); return { status: r.status, data: await r.json().catch(() => null) }; } catch { return { status: 0, data: null }; }
}
const FROM = 'belluh_word_from';
/** Whether somebody's link brought them here, for counting how it spreads. Nothing about whose. */
export const cameByWord = () => { try { sessionStorage.setItem(FROM, '1'); } catch { /* storage off: it isn't counted */ } };
const via = () => { try { return sessionStorage.getItem(FROM) === '1'; } catch { return false; } };

export const words = {
  /** `looked`: whoever sets it has seen today's word already */
  lay: (x: { id: string; mine: string; two: boolean; card: string; name: string; lang: string; tz: string; day: string; looked: boolean }) => ask<{ rev?: number; now?: number; many?: boolean }>('lay', { p_id: x.id, p_mine: x.mine, p_two: x.two, p_card: x.card, p_name: x.name, p_lang: x.lang, p_tz: x.tz, p_day: x.day, p_looked: x.looked, p_via: via() }),
  /** `again`: whoever was asked is here in another browser */
  sit: (id: string, mine: string, name: string, looked: boolean, again = false) => ask<{ n?: number; full?: boolean; many?: boolean }>('sit', { p_id: id, p_mine: mine, p_name: name, p_looked: looked, p_again: again }),
  /** Only `rev` and `now` when nothing has changed since */
  see: async (id: string, rev: number | null): Promise<Reply<{ rev: number; now: number; table: Raw | null }>> => { const r = await ask<any>('see', { p_id: id, p_rev: rev }); return { status: r.status, data: r.data ? { rev: Number(r.data.rev) || 0, now: Number(r.data.now) || Date.now(), table: rawFrom(r.data) } : null }; },
  look: (id: string, mine: string) => ask<boolean>('look', { p_id: id, p_mine: mine }),
  slip: (id: string, mine: string, who: number) => ask<{ k?: number; day?: string; at?: number; early?: boolean; many?: boolean }>('slip', { p_id: id, p_mine: mine, p_who: who }),
  quote: (id: string, mine: string, k: number, line: string) => ask<boolean>('quote', { p_id: id, p_mine: mine, p_k: k, p_line: line }),
  plea: (id: string, mine: string, k: number, plea: number) => ask<boolean>('plea', { p_id: id, p_mine: mine, p_k: k, p_plea: plea }),
  /** Somebody gets up, or whoever set the table shows them out */
  rise: (id: string, mine: string, n: number) => ask<boolean>('rise', { p_id: id, p_mine: mine, p_n: n }),
  /** The way into the Belluh one of the two has now, left for the other one behind the same link */
  door: (id: string, mine: string, sealed: string) => ask<boolean>('door', { p_id: id, p_mine: mine, p_sealed: sealed }),
  /** One more, by somebody who plays alone. How many there have been in this language today, once that's worth saying. */
  tick: (lang: string) => ask<number | null>('tick', { p_lang: lang }),
};
/** When to look again: often while something's happening, less and less while nothing is, and not at all while nobody's looking at this page */
export const nextLook = (quiet: number, big: boolean): number => (big ? 3000 : quiet < 60_000 ? 3500 : quiet < 300_000 ? 7000 : quiet < 1_200_000 ? 15_000 : 40_000);
