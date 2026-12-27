// A question put to the two of them (docs/belluh-agent.md, "Settling it"): what there is to swipe, each swipe as it's made, and what both want.
// What the other one swiped never comes to this phone: the database only says when it's the same (settle_said, 20261231010000_bella_works.sql).
import { supabase } from '../lib/supabaseClient';

export interface Choice { title: string; line: string | null; emoji: string; url: string | null }
export interface Settle {
  id: string; question: string; options: Choice[]; one: boolean; status: 'open' | 'settled' | 'none' | 'closed'; mine_asked: boolean; /** The other one has them too */ sent: boolean; second: boolean;
  /** One phone goes round: nobody has joined them yet */
  phone: boolean; mine: (boolean | null)[]; after: (boolean | null)[] | null; theirs_done: boolean; both: number[]; at: string; settled_at: string | null; seen: boolean;
}
const ask = async <T>(fn: string, args: Record<string, unknown> = {}): Promise<T | null> => { try { const { data, error } = await supabase.rpc(fn, args); return error ? null : (data as T); } catch { return null; } };

export const settle = {
  list: () => ask<Settle[]>('settle_list'),
  one: (id: string) => ask<Settle>('settle_one', { p_id: id }),
  /** null takes a swipe back, as long as it isn't settled */
  swipe: (id: string, card: number, yes: boolean | null, second = false) => ask<Settle>('settle_swipe', { p_id: id, p_card: card, p_yes: yes, p_second: second }),
  seen: (id: string) => ask<null>('settle_seen', { p_id: id }),
  close: (id: string) => ask<null>('settle_close', { p_id: id }),
};
/** Cards this one hasn't come to, in an order of their own: hers for whoever asked, another for the other, so the first card doesn't win by being first */
export function cardsLeft(s: Settle, second = s.second): number[] {
  const n = s.options.length, step = [3, 5, 7, 2].find(k => n % k !== 0 && k < n) ?? 1, order = Array.from({ length: n }, (_, i) => (second ? (i * step + 1) % n : i)), had = s.phone && second ? s.after ?? [] : s.mine;
  return order.filter(i => typeof had[i] !== 'boolean');
}
/** Something here still waits for this person: cards to swipe, or an answer they haven't seen */
export const waitsForMe = (s: Settle): boolean => (s.status === 'open' ? cardsLeft(s).length > 0 || (s.phone && cardsLeft(s, true).length > 0) : (s.status === 'settled' || s.status === 'none') && !s.seen);
