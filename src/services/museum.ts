// Asks the database for the museum (supabase/migrations/20261227020000_museum.sql). Null: it couldn't be reached, or isn't there yet.
import { supabase } from '../lib/supabaseClient';
import { drawDayFrom, rowFrom, type DrawDay, type Row } from '../lib/draw/day';
import { pack } from '../lib/draw/ink';
import type { Work } from '../lib/draw/work';
import type { Pair } from '../lib/draw/keep';

export interface Names { me: string; them: string }
export const museum = {
  day: async (d: string, partner: string | null, n: Names): Promise<DrawDay | null> => { const { data, error } = await supabase.rpc('draw_day', { p_day: d, p_partner: partner }); return error ? null : drawDayFrom(data, n.me, n.them); },
  keep: async (d: string, prompt: number, w: Work, partner: string | null, n: Names): Promise<DrawDay | null> => { const { data, error } = await supabase.rpc('draw_keep', { p_day: d, p_prompt: prompt, p_ink: pack(w.drawing), p_quote: w.quote, p_tries: w.tries, p_hour: w.hour, p_partner: partner }); return error ? null : drawDayFrom(data, n.me, n.them); },
  buy: async (r: Row, me: string, partner: string, price: number): Promise<boolean> => { const { data, error } = await supabase.rpc('draw_buy', { p_artist: r.mine ? me : partner, p_day: r.day, p_slot: r.slot, p_price: price }); return !error && data === true; },
  drop: async (r: Row, me: string, partner: string): Promise<boolean> => { const { data, error } = await supabase.rpc('draw_drop', { p_artist: r.mine ? me : partner, p_day: r.day, p_slot: r.slot }); return !error && data === true; },
  wall: async (partner: string | null, before: string | null, n: Names, days = 30): Promise<Row[] | null> => { const { data, error } = await supabase.rpc('draw_rooms', { p_partner: partner, p_before: before, p_days: days }); return error || !Array.isArray(data) ? null : data.map((x: any) => rowFrom(x, x?.mine === true, n.me, n.them)).filter((x): x is Row => !!x); },
  /** The two that came through a link go in first, on the day this museum opens */
  hang: async (d: string, p: Pair): Promise<boolean> => { const out = (w: Work, price: number | null) => ({ ink: pack(w.drawing), quote: w.quote, tries: w.tries, hour: w.hour, price, artist: w.artist }); const { data, error } = await supabase.rpc('draw_link', { p_day: d, p_link: p.id, p_mine: out(p.mine, p.got), p_theirs: out(p.theirs, p.paid) }); return !error && data === true; },
};
