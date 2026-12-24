// What Belluh's server is asked for Other Half (supabase/functions/belluh-half): to carry a sealed half from one phone to
// the other, and to count taps on a picture the two of them put up. It can't open the halves it carries.
import { supabaseUrl } from '../supabaseUrl.ts';
import { proofOf, type Side, type Told } from './half.ts';

const at = `${supabaseUrl}/functions/v1/belluh-half`;
/** `status` 0: it couldn't be reached. 404: there's no such thing, or not any more. 409: someone was first. 429: too many. */
export interface Reply<T> { status: number; data: T | null }
async function post<T>(q: Record<string, string>, body?: BodyInit, type = 'application/json'): Promise<Reply<T>> {
  try {
    const r = await fetch(`${at}?${new URLSearchParams(q)}`, { method: 'POST', headers: { 'Content-Type': type }, body });
    return { status: r.status, data: r.headers.get('content-type')?.includes('json') ? await r.json() : await r.arrayBuffer() as T };
  } catch { return { status: 0, data: null }; }
}
const json = <T,>(q: Record<string, string>, b: object = {}) => post<T>(q, JSON.stringify(b));

/** Which vote or half brought them here, for counting how it spreads. Nothing about who. */
const FROM = 'belluh_half_from';
export const cameFrom = (v: string) => { try { sessionStorage.setItem(FROM, v); } catch { /* storage off: it isn't counted */ } };
const from = (): Record<string, string> => { try { const v = sessionStorage.getItem(FROM); return v ? { via: v } : {}; } catch { return {}; } };

export const halves = {
  leave: async (bytes: Uint8Array, key: string, lang: string) => post<{ id: string }>({ do: 'leave', proof: await proofOf(key), lang, ...from() }, bytes as BodyInit, 'application/octet-stream'),
  get: (id: string, side: Side) => post<ArrayBuffer>({ do: 'get', id, side }),
  /** Is the other one in yet? */
  look: (id: string) => json<{ both: boolean }>({ do: 'look', id }),
  answer: (id: string, bytes: Uint8Array) => post<{ ok: true }>({ do: 'answer', id }, bytes as BodyInit, 'application/octet-stream'),
  drop: async (id: string, key: string) => json<{ ok: true }>({ do: 'drop', id, proof: await proofOf(key) }),
};

export interface VoteView {
  id: string; names: [string, string]; told: [Told | null, Told | null]; pair: number; ends: number; top: number; clocks: [string, string] | null;
  /** The picture, both halves (pack.ts) */
  picture: string;
  taps: [number, number]; mine: 0 | 1 | null; closes: string; open: boolean;
}
export type NewVote = Omit<VoteView, 'id' | 'picture' | 'taps' | 'mine' | 'closes' | 'open'> & { lang: string };

/** This browser, for one tap each: a number made here, tied to nothing */
export function whoHere(): string {
  const K = 'belluh_half_who', make = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
  try { let v = localStorage.getItem(K); if (!v || !/^[0-9a-f]{24}$/.test(v)) { v = make(); localStorage.setItem(K, v); } return v; } catch { return make(); }
}
export const isVote = (v: unknown): v is string => typeof v === 'string' && /^[a-z2-9]{10}$/.test(v);
export const votes = {
  open: (v: NewVote, picture: Blob) => { const f = new FormData(); f.set('facts', JSON.stringify(v)); f.set('picture', picture, 'both.jpg'); return postForm<{ id: string; owner: string }>({ do: 'open', ...from() }, f); },
  see: (id: string) => json<VoteView>({ do: 'see', v: id }, { who: whoHere() }),
  tap: (id: string, side: 0 | 1) => json<VoteView>({ do: 'tap', v: id }, { who: whoHere(), side }),
  /** By whoever put it up, or by anyone who's in it: it's gone at once either way */
  down: (id: string, owner?: string) => json<{ ok: true }>({ do: 'down', v: id }, { owner: owner ?? null }),
};
async function postForm<T>(q: Record<string, string>, f: FormData): Promise<Reply<T>> {
  try { const r = await fetch(`${at}?${new URLSearchParams(q)}`, { method: 'POST', body: f }); return { status: r.status, data: await r.json().catch(() => null) }; } catch { return { status: 0, data: null }; }
}
