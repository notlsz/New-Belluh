// The server of docs/day.md is the database itself (supabase/migrations/20270101010000_day.sql): where an answer waits for whoever asked, and who's coming to
// dinner. It can't read a name or a day. Everything works without it as well, by sending the other one a link.
import { supabaseKey, supabaseUrl } from '../supabaseUrl.ts';

/** `status` 0: it couldn't be reached */
export interface Reply<T> { status: number; data: T | null }
async function ask<T>(fn: string, args: object): Promise<Reply<T>> {
  try { const r = await fetch(`${supabaseUrl}/rest/v1/rpc/day_${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: supabaseKey }, body: JSON.stringify(args), keepalive: true }); return { status: r.status, data: await r.json().catch(() => null) }; } catch { return { status: 0, data: null }; }
}
const FROM = 'belluh_day_from';
/** Whether somebody's invitation brought them here, for counting how it spreads. Nothing about whose. */
export const cameByInvite = () => { try { sessionStorage.setItem(FROM, '1'); } catch { /* storage off: it isn't counted */ } };
export const via = () => { try { return sessionStorage.getItem(FROM) === '1'; } catch { return false; } };

export interface Guest { n: number; name: string; brings: number }
export const day = {
  answer: (id: string, said: string) => ask<{ ok?: boolean; taken?: boolean; many?: boolean }>('answer', { p_id: id, p_said: said }),
  look: (id: string) => ask<{ said: string; settled: 0 | 1 | null }>('look', { p_id: id }),
  settle: (id: string, side: 0 | 1) => ask<boolean>('settle', { p_id: id, p_side: side }),
  come: (id: string, mine: string, name: string, brings: number) => ask<{ n?: number; full?: boolean; many?: boolean }>('come', { p_id: id, p_mine: mine, p_name: name, p_brings: brings, p_via: via() }),
  /** Only `rev` when nothing has changed since */
  who: (id: string, rev: number | null) => ask<{ rev: number; all?: number; guests?: Guest[] }>('who', { p_id: id, p_rev: rev }),
  /** `key`: the two of them's, or the guest's own */
  off: (id: string, key: string, n: number) => ask<boolean>('off', { p_id: id, p_key: key, p_n: n }),
  keep: (id: string, key: string, stays: boolean) => ask<boolean>('keep', { p_id: id, p_key: key, p_keep: stays }),
};
