// What the two of them have together that begins with a day (docs/day.md): letters that wait for theirs, a place's first hundred, and the one question we ask ourselves.
// Null: it couldn't be reached.
import { supabase } from '../lib/supabaseClient';
import type { Envelope } from '../lib/day/link';

const call = async (fn: string, args: object = {}): Promise<any> => { try { const { data, error } = await supabase.rpc(fn, args as any); return error ? null : data; } catch { return null; } };

/** A letter from one of them to the other. `mine`: whoever's looking wrote it. What it says only comes on its day (src/lib/day/api.ts, letter). */
export interface Ours { id: string; key: string; mine: boolean; day: number; on: string; at: string; read: boolean }
const oursFrom = (x: any): Ours | null => (/^[a-z2-9]{12}$/.test(x?.id ?? '') && /^[\w-]{22}$/.test(x.key ?? '') && /^\d{4}-\d\d-\d\d$/.test(x.on ?? '') && Number.isInteger(x.day) ? { id: x.id, key: x.key, mine: x.mine === true, day: x.day, on: x.on, at: String(x.at ?? ''), read: x.read === true } : null);
/** The same, as the envelope the pages draw */
export const envelopeOf = (l: Ours, me: string, them: string): Envelope => ({ id: l.id, key: l.key, day: l.day, on: l.on, from: l.mine ? me : them, to: l.mine ? them : me });
export const ourLetters = {
  all: async (): Promise<Ours[] | null> => { const r = await call('letters_ours'); return Array.isArray(r) ? r.map(oursFrom).filter((x): x is Ours => !!x) : null; },
  keep: async (l: { id: string; mine: string; key: string; day: number }): Promise<boolean> => (await call('letter_keep', { p_id: l.id, p_mine: l.mine, p_key: l.key, p_day: l.day })) === true,
  take: async (id: string): Promise<boolean> => (await call('letter_take', { p_id: id })) === true,
};

/** The book everybody has written them a line in (src/lib/day/book.ts), kept on both phones: its key, their own number for it, and the day they count from in it */
export interface Kept { id: string; owner: string; key: string; d: string }
const keptFrom = (x: any): Kept | null => (/^[0-9a-f]{24}$/.test(x?.id ?? '') && /^[a-z2-9]{32}$/.test(x.owner ?? '') && /^[\w-]{22}$/.test(x.key ?? '') && /^\d{4}-\d\d-\d\d$/.test(x.since ?? '') ? { id: x.id, owner: x.owner, key: x.key, d: x.since } : null);
export const ourBooks = {
  all: async (): Promise<Kept[] | null> => { const r = await call('books_ours'); return Array.isArray(r) ? r.map(keptFrom).filter((x): x is Kept => !!x) : null; },
  keep: async (b: Kept): Promise<boolean> => (await call('book_keep', { p_id: b.id, p_owner: b.owner, p_key: b.key, p_since: b.d })) === true,
};

/** Which of a place's first hundred the two of them are */
export interface Seat { n: number; name: string }
const seatFrom = (x: any): Seat | null => (Number.isInteger(x?.n) && x.n > 0 && typeof x.name === 'string' ? { n: x.n, name: x.name } : null);
export const seats = {
  /** 'alone': the other one isn't in yet. 'full': they were too late. */
  sit: async (code: string): Promise<(Seat & { new: boolean }) | 'alone' | 'full' | null> => { const r = await call('place_sit', { p_code: code }); if (r?.alone) return 'alone'; if (r?.full) return 'full'; const s = seatFrom(r); return s ? { ...s, new: r.new === true } : null; },
  mine: async (): Promise<Seat | null> => seatFrom(await call('place_mine')),
};

/** "If Belluh were gone tomorrow, would you miss it?": 2 very much, 1 a little, 0 not really. The why is read by the people who make Belluh, and they're told so before they write it. */
export type Miss = 0 | 1 | 2;
/** Whoever wrote why can be written back to, by hand, from belluh.com/numbers (docs/numbers.md) */
export interface Said { why: string; new: boolean; talk: { id: number; ours: boolean; text: string }[] }
/** Which of them is the newest: a card on Home for each, once */
export const lastOf = (s: Said): number => s.talk[s.talk.length - 1]?.id ?? 0;
export const talk = {
  mine: async (): Promise<Said | null> => ((await call('talk_mine')) as Said | null) ?? null,
  say: async (text: string): Promise<boolean> => (await call('talk_say', { p_text: text })) === true,
  read: async (): Promise<void> => { await call('talk_read'); },
};
export const miss = {
  /** Asked once in a life, two weeks in at the earliest, and only of two who are both here */
  due: async (): Promise<boolean> => (await call('miss_due')) === true,
  say: async (how: Miss, why: string | null, lang: string): Promise<boolean> => (await call('miss_say', { p_how: how, p_why: why, p_lang: lang })) === true,
};
