// Asks the database for Jinx (supabase/migrations/20261226030000_jinx.sql). Null: it couldn't be reached, or isn't there yet.
import { supabase } from '../lib/supabaseClient';
import { jinxFrom, type JinxDay, type JinxPick } from '../lib/jinx';

const day = (data: unknown, error: unknown): JinxDay | null => (error || !data ? null : jinxFrom(data));
export const jinx = {
  day: async (d: string, partner: string | null) => { const { data, error } = await supabase.rpc('jinx_day', { p_day: d, p_partner: partner }); return day(data, error); },
  play: async (d: string, picks: JinxPick[], partner: string | null) => { const { data, error } = await supabase.rpc('jinx_play', { p_day: d, p_picks: picks, p_partner: partner }); return day(data, error); },
  /** "Jinx!" Whoever says it first is owed one. Who that was, or null when nobody could be asked. */
  call: async (day: string, partner: string): Promise<'me' | 'them' | null> => { const { data, error } = await supabase.rpc('jinx_call', { p_day: day, p_partner: partner }); const by = (data as { by?: string } | null)?.by; return !error && (by === 'me' || by === 'them') ? by : null; },
};
