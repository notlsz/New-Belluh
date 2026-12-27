// Asks the database for the two of them's kisses (supabase/migrations/20261229010000_kisses.sql). Undefined: it couldn't be reached, or isn't there yet.
import { supabase } from '../lib/supabaseClient';
import { ACTS, read, type Kiss } from '../lib/kiss/kiss';
import { drop, kept, type Kept } from '../lib/kiss/keep';
import { isDay, zone } from '../lib/word/day';
import { placeHere } from '../i18n/place';

export interface Hung { id: string; day: string; at: number; line: string; kiss: Kiss; /** Seconds after both phones had said so */ late: number | null; /** How many it paid for */ paid: number; /** Whose phone it was: that one's thumb is the left one */ owner: string; /** The country it was in: what their song is made of (docs/kiss-song.md) */ place?: string | null; /** Held from two phones, this many days after the last real one (docs/afar.md). `kiss.far` says so too, until it's closed. */ far?: number | null; closed?: boolean }
export interface KissDay { now: number; n: number; best: number; /** Newest first */ today: Hung[]; /** When both phones said "now" today, if they have */ call: number | null; owed: { me: number; them: number }; /** They were called where they are, on two phones */ apart: boolean; /** They live in two places, or did it from two phones the last time: Home begins with that */ away: boolean; /** Since when the other one's thumb has been waiting somewhere else */ far: number | null; /** Since the last real one. Null: there's never been one, or an older server. */ days: number | null; /** From afar, and not closed yet */ gaps: number }
const hung = (x: any): Hung | null => { const whole = read(x?.line), kiss = whole && x.closed === true ? { ...whole, far: undefined } : whole; return kiss && typeof x.id === 'string' && isDay(x.day) ? { id: x.id, day: x.day, at: Number(x.at) || 0, line: x.line, kiss, late: Number.isInteger(x.late) ? x.late : null, paid: Number(x.paid) || 0, owner: String(x.owner), place: typeof x.place === 'string' ? x.place : null, far: whole!.far ?? null, closed: x.closed === true } : null; };
const many = (a: unknown): Hung[] => (Array.isArray(a) ? a.map(hung).filter((h): h is Hung => !!h) : []);
const dayFrom = (x: any): KissDay | undefined => (x && typeof x === 'object' && 'now' in x ? { now: Number(x.now) || Date.now(), n: Number(x.n) || 0, best: Number(x.best) || 0, today: many(x.today), call: Number(x.call) || null, owed: { me: Number(x.owed?.me) || 0, them: Number(x.owed?.them) || 0 }, apart: x.apart === true, away: x.away === true, far: Number(x.far) || null, days: Number.isInteger(x.days) ? x.days : null, gaps: Number(x.gaps) || 0 } : undefined);
const call = async (fn: string, args: object): Promise<any> => { const { data, error } = await supabase.rpc(fn, args as any); return error ? undefined : data; };

export const kisses = {
  day: async (day: string, partner: string | null): Promise<KissDay | undefined> => dayFrom(await call('kiss_day', { p_day: day, p_partner: partner })),
  keep: async (k: Kept, partner: string | null): Promise<(KissDay & { paid: number; closed: number }) | undefined> => {
    const x = read(k.line); if (!x) return undefined; const args = { p_id: k.id, p_day: k.day, p_tz: zone(), p_at: k.at, p_line: k.line, p_ms: Math.round(x.ms), p_act: ACTS.indexOf(x.act), p_partner: partner };
    // A server that hasn't heard of the place yet still gets the kiss
    const r = x.far !== undefined ? await call('kiss_keep', { ...args, p_place: placeHere(), p_far: x.far }) : (await call('kiss_keep', { ...args, p_place: placeHere() })) ?? (await call('kiss_keep', args)), d = dayFrom(r);
    return d && { ...d, paid: Number(r.paid) || 0, closed: Number(r.closed) || 0 };
  },
  all: async (partner: string | null, before: number | null, n = 120): Promise<Hung[] | undefined> => { const r = await call('kisses_all', { p_partner: partner, p_before: before, p_n: n }); return r === undefined ? undefined : many(r); },
  /** Every one there's been, the oldest first: what their songs are made of */
  every: async (partner: string | null): Promise<Hung[] | undefined> => { const all: Hung[] = []; for (let i = 0; i < 8; i++) { const r = await kisses.all(partner, all.length ? all[all.length - 1].at : null, 400); if (!r) return all.length ? all.reverse() : undefined; all.push(...r); if (r.length < 400) break; } return all.reverse(); },
  down: async (id: string): Promise<boolean> => (await call('kiss_drop', { p_id: id })) === true,
  /** The room the two of them meet in from two phones (docs/afar.md): its name, whose thumb is which, and how long it's been */
  farOpen: async (partner: string, day: string): Promise<{ room: string; side: 0 | 1; days: number | null } | null> => { const r = await call('far_open', { p_partner: partner, p_day: day }); return typeof r?.room === 'string' && (r.side === 0 || r.side === 1) ? { room: r.room, side: r.side, days: Number.isInteger(r.days) ? r.days : null } : null; },
  farShut: async (partner: string): Promise<void> => { await call('far_shut', { p_partner: partner }); },
  /** Not tonight */
  hush: async (day: string, partner: string): Promise<boolean> => (await call('kiss_hush', { p_day: day, p_partner: partner })) === true,
  /** What this phone saw before anybody was signed in on it, or while there was no connection. True when something has been hung. */
  bring: async (partner: string | null): Promise<boolean> => { let any = false; for (const k of kept().reverse()) { if (!(await kisses.keep(k, partner))) break; drop([k.id]); any = true; } return any; },
};
