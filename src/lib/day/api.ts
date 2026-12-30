// The server of docs/day.md is the database itself (supabase/migrations/20270101010000_day.sql): where an answer waits for whoever asked, and who's coming to
// dinner. It can't read a name or a day. Everything works without it as well, by sending the other one a link.
import { supabaseKey, supabaseUrl } from '../supabaseUrl.ts';

/** `status` 0: it couldn't be reached */
export interface Reply<T> { status: number; data: T | null }
async function ask<T>(fn: string, args: object, of = 'day'): Promise<Reply<T>> {
  try { const r = await fetch(`${supabaseUrl}/rest/v1/rpc/${of}_${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: supabaseKey }, body: JSON.stringify(args), keepalive: true }); return { status: r.status, data: await r.json().catch(() => null) }; } catch { return { status: 0, data: null }; }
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
  // Everybody's list (src/lib/day/all.ts)
  put: (id: string, mine: string, two: string) => ask<{ n?: number; full?: boolean; many?: boolean }>('put', { p_id: id, p_mine: mine, p_two: two, p_via: via() }),
  all: (id: string, rev: number | null) => ask<{ rev: number; twos?: { n: number; two: string }[] }>('all', { p_id: id, p_rev: rev }),
  /** `key`: whoever began the list, or the phone that put them there */
  out: (id: string, key: string, n: number) => ask<boolean>('out', { p_id: id, p_key: key, p_n: n }),
  // A letter for later (src/lib/day/letter.ts). What's in it only comes back on its day
  write: (id: string, mine: string, shut: string, opens: string) => ask<{ ok?: boolean; taken?: boolean; many?: boolean }>('write', { p_id: id, p_mine: mine, p_shut: shut, p_opens: opens }),
  letter: (id: string) => ask<{ opens: string; shut?: string } | null>('letter', { p_id: id, p_tz: zone() }),
  unwrite: (id: string, mine: string) => ask<boolean>('unwrite', { p_id: id, p_mine: mine }),
};
/** The book (src/lib/day/book.ts). `opens` null: the next morning that's free. */
export const book = {
  put: (id: string, mine: string, who: string, shut: string | null, opens: string | null) => ask<{ n?: number; on?: string | null; full?: boolean; many?: boolean }>('put', { p_id: id, p_mine: mine, p_who: who, p_shut: shut, p_opens: opens, p_tz: zone(), p_via: via() }, 'book'),
  /** Only `rev` when nothing has changed since */
  all: (id: string, rev: number | null) => ask<{ rev: number; breaks?: string | null; lines?: { n: number; who: string; on: string | null; read: boolean }[] }>('all', { p_id: id, p_rev: rev }, 'book'),
  /** What one says, once it's its day: only for the two of them */
  line: (id: string, owner: string, n: number) => ask<{ on: string; shut?: string } | null>('line', { p_id: id, p_owner: owner, p_n: n, p_tz: zone() }, 'book'),
  out: (id: string, key: string, n: number) => ask<boolean>('out', { p_id: id, p_key: key, p_n: n }, 'book'),
  /** Every seal, a week from now; or not after all */
  break: (id: string, owner: string, yes: boolean) => ask<{ breaks: string | null } | null>('break', { p_id: id, p_owner: owner, p_yes: yes }, 'book'),
  end: (id: string, owner: string) => ask<boolean>('end', { p_id: id, p_owner: owner }, 'book'),
};
const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; } };

/** A place whose first hundred have Duo for good (docs/day.md, "A place"): how many there have said their day, and how many of them have been together longer. Only the day is sent. */
export interface Place { code: string; name: string; seats: number; left: number; said: number; longer: number | null }
export const isPlace = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9]{2,30}$/.test(v);
export const place = { see: (code: string) => ask<Place>('see', { p_code: code }, 'place'), say: (code: string, mine: string, since: string) => ask<Place & { many?: boolean }>('say', { p_code: code, p_mine: mine, p_since: since }, 'place') };
