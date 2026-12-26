// Asks the database for the two of them's words (supabase/migrations/20261228020000_slips.sql). Null: it couldn't be reached, or isn't there yet.
import { supabase } from '../lib/supabaseClient';
import { quoteFrom } from '../lib/quote';
import { isDay, needed } from '../lib/word/day';
import { LINE, pleaFrom, PLEAS, type Plea } from '../lib/word/table';

export interface OurSlip { id: string; /** Whoever is asking said it */ me: boolean; /** Whoever said it said so themselves */ owned: boolean; day: string; lang: string; word: string; quote: string; plea: Plea | null; at: number }
export interface Today { now: number; mine: { looked: number; lang: string } | null; /** Theirs, while it's still that day where they are */ theirs: { looked: number; lang: string; day: string; tz: string } | null; /** What the other one won't let me say today. Never a word somebody needs, whatever their phone sent. */ ban: string | null; banned: { word: string; vetoed: boolean } | null; /** I said it less often yesterday */ won: boolean; slips: OurSlip[]; run: number }
const slipFrom = (x: any): OurSlip | null => (typeof x?.id === 'string' && isDay(x.day) ? { id: x.id, me: x.me === true, owned: x.owned === true, day: x.day, lang: String(x.lang), word: String(x.word), quote: quoteFrom(x.quote, LINE), plea: pleaFrom(x.plea), at: Number(x.at) || 0 } : null);
function todayFrom(x: any): Today | null {
  if (!x || typeof x !== 'object') return null; const n = (v: unknown) => Number(v) || 0;
  return { now: n(x.now) || Date.now(), mine: x.mine ? { looked: n(x.mine.looked), lang: String(x.mine.lang) } : null, theirs: x.theirs && isDay(x.theirs.day) ? { looked: n(x.theirs.looked), lang: String(x.theirs.lang), day: x.theirs.day, tz: String(x.theirs.tz) } : null, ban: typeof x.ban === 'string' && !needed(x.ban, x.mine?.lang) ? x.ban : null, banned: x.banned ? { word: String(x.banned.word), vetoed: x.banned.vetoed === true } : null, won: x.won === true, slips: (Array.isArray(x.slips) ? x.slips : []).map(slipFrom).filter((s: OurSlip | null): s is OurSlip => !!s), run: n(x.run) };
}
const call = async (fn: string, args: object): Promise<any> => { const { data, error } = await supabase.rpc(fn, args as any); return error ? undefined : data; };
export const ours = {
  today: async (day: string, partner: string | null): Promise<Today | null> => todayFrom(await call('word_today', { p_day: day, p_partner: partner })),
  seen: async (day: string, lang: string, tz: string, partner: string | null): Promise<Today | null> => todayFrom(await call('word_seen', { p_day: day, p_lang: lang, p_tz: tz, p_partner: partner })),
  /** `mine`: I said it. 'early': they haven't seen their word yet. */
  add: async (day: string, mine: boolean, word: string, partner: string): Promise<OurSlip | 'early' | null> => { const r = await call('slip_add', { p_day: day, p_mine: mine, p_word: word, p_partner: partner }); return r?.early ? 'early' : slipFrom(r); },
  line: async (id: string, line: string): Promise<boolean> => (await call('slip_line', { p_id: id, p_line: quoteFrom(line, LINE) })) === true,
  plea: async (id: string, p: Plea): Promise<boolean> => (await call('slip_plea', { p_id: id, p_plea: PLEAS.indexOf(p) })) === true,
  all: async (partner: string | null, before: number | null, n = 200): Promise<OurSlip[] | null> => { const r = await call('slips_all', { p_partner: partner, p_before: before, p_n: n }); return Array.isArray(r) ? r.map(slipFrom).filter((s): s is OurSlip => !!s) : null; },
  ban: async (day: string, word: string, partner: string): Promise<Today | null> => todayFrom(await call('word_ban', { p_day: day, p_word: word, p_partner: partner })),
  veto: async (day: string): Promise<boolean> => (await call('word_veto', { p_day: day })) === true,
  bring: async (link: string, rows: { k: string; day: string; mine: boolean; own: boolean; lang: string; word: string; quote: string; plea: Plea | null; at: number }[]): Promise<boolean> => typeof (await call('slips_bring', { p_link: link, p_rows: rows.map(r => ({ k: r.k, day: r.day, mine: r.mine, owned: r.own, lang: r.lang, word: r.word, quote: r.quote, plea: r.plea ? PLEAS.indexOf(r.plea) : null, at: r.at })) })) === 'number',
};
