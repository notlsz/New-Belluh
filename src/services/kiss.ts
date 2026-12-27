// Asks the database for the two of them's kisses (supabase/migrations/20261229010000_kisses.sql). Undefined: it couldn't be reached, or isn't there yet.
import { supabase } from '../lib/supabaseClient';
import { ACTS, read, type Kiss } from '../lib/kiss/kiss';
import { drop, kept, type Kept } from '../lib/kiss/keep';
import { isDay, zone } from '../lib/word/day';
import { placeHere } from '../i18n/place';

export interface Hung { id: string; day: string; at: number; line: string; kiss: Kiss; /** Seconds after both phones had said so */ late: number | null; /** How many it paid for */ paid: number; /** Whose phone it was: that one's thumb is the left one */ owner: string; /** The country it was in: what their song is made of (docs/kiss-song.md) */ place?: string | null }
export interface KissDay { now: number; n: number; best: number; /** Newest first */ today: Hung[]; /** When both phones said "now" today, if they have */ call: number | null; owed: { me: number; them: number } }
const hung = (x: any): Hung | null => { const kiss = read(x?.line); return kiss && typeof x.id === 'string' && isDay(x.day) ? { id: x.id, day: x.day, at: Number(x.at) || 0, line: x.line, kiss, late: Number.isInteger(x.late) ? x.late : null, paid: Number(x.paid) || 0, owner: String(x.owner), place: typeof x.place === 'string' ? x.place : null } : null; };
const many = (a: unknown): Hung[] => (Array.isArray(a) ? a.map(hung).filter((h): h is Hung => !!h) : []);
const dayFrom = (x: any): KissDay | undefined => (x && typeof x === 'object' && 'now' in x ? { now: Number(x.now) || Date.now(), n: Number(x.n) || 0, best: Number(x.best) || 0, today: many(x.today), call: Number(x.call) || null, owed: { me: Number(x.owed?.me) || 0, them: Number(x.owed?.them) || 0 } } : undefined);
const call = async (fn: string, args: object): Promise<any> => { const { data, error } = await supabase.rpc(fn, args as any); return error ? undefined : data; };

export const kisses = {
  day: async (day: string, partner: string | null): Promise<KissDay | undefined> => dayFrom(await call('kiss_day', { p_day: day, p_partner: partner })),
  keep: async (k: Kept, partner: string | null): Promise<(KissDay & { paid: number }) | undefined> => {
    const x = read(k.line); if (!x) return undefined; const args = { p_id: k.id, p_day: k.day, p_tz: zone(), p_at: k.at, p_line: k.line, p_ms: Math.round(x.ms), p_act: ACTS.indexOf(x.act), p_partner: partner };
    // A server that hasn't heard of the place yet still gets the kiss
    const r = (await call('kiss_keep', { ...args, p_place: placeHere() })) ?? (await call('kiss_keep', args)), d = dayFrom(r);
    return d && { ...d, paid: Number(r.paid) || 0 };
  },
  all: async (partner: string | null, before: number | null, n = 120): Promise<Hung[] | undefined> => { const r = await call('kisses_all', { p_partner: partner, p_before: before, p_n: n }); return r === undefined ? undefined : many(r); },
  /** Every one there's been, the oldest first: what their songs are made of */
  every: async (partner: string | null): Promise<Hung[] | undefined> => { const all: Hung[] = []; for (let i = 0; i < 8; i++) { const r = await kisses.all(partner, all.length ? all[all.length - 1].at : null, 400); if (!r) return all.length ? all.reverse() : undefined; all.push(...r); if (r.length < 400) break; } return all.reverse(); },
  down: async (id: string): Promise<boolean> => (await call('kiss_drop', { p_id: id })) === true,
  /** Not tonight */
  hush: async (day: string, partner: string): Promise<boolean> => (await call('kiss_hush', { p_day: day, p_partner: partner })) === true,
  /** What this phone saw before anybody was signed in on it, or while there was no connection. True when something has been hung. */
  bring: async (partner: string | null): Promise<boolean> => { let any = false; for (const k of kept().reverse()) { if (!(await kisses.keep(k, partner))) break; drop([k.id]); any = true; } return any; },
};
