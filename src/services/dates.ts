// The standing date from the app's side: what Belluh's server says about it, and the few things either of you can do.
// The last answer stays in memory only (where you go out is nobody else's business on a shared computer), so coming back
// to Home draws it at once and then checks.
import { supabase } from '../lib/supabaseClient';
import type { Answer, DateView, Every, Felt, Hint, NightView, PayView, StopView } from '../../supabase/functions/_shared/dates';

export type { Answer, DateView, Every, Felt, Hint, NightView, PayView, StopView };

/** What the sheet sends. Only what's there changes; null clears it. */
export interface DateForm { every?: Every; evenings?: number[]; hour?: string | null; budget?: number | null; place?: string; their_place?: string | null; avoid?: string | null }
export interface DateReply { dates?: DateView; no_more?: boolean; said?: string | null; found?: boolean | null; name?: string | null; country?: string | null; error?: string; need?: 'place' | 'their_place' }

const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return 'America/New_York'; } };

/** Null when the server can't be reached or doesn't know the question yet; an { error } it gave comes back as it is */
async function ask<T extends object>(fn: string, body: object): Promise<(T & { error?: string }) | null> {
  try {
    const { data, error } = await supabase.functions.invoke(fn, { body: { ...body, timezone: tz() } });
    if (!error) return data ?? null;
    const said = await (error as { context?: Response }).context?.json?.().catch(() => null);
    return said && typeof said.error === 'string' ? said : null;
  } catch { return null; }
}

let last: { me: string; view: DateView } | null = null;
const agent = async (me: string, body: object): Promise<DateReply | null> => {
  const r = await ask<DateReply>('belluh-agent', body);
  if (r?.dates) last = { me, view: r.dates };
  return r;
};

export const dates = {
  /** What this screen showed last, for this person */
  last: (me: string): DateView | null => (last?.me === me ? last.view : null),
  view: async (me: string): Promise<DateView | null> => (await agent(me, { action: 'dates' }))?.dates ?? null,
  /** Is it on the map, and which place is it? `found` is null when nobody could look. The answer also gets what's around it ready, so planning is quick. */
  place: async (place: string): Promise<{ found: boolean | null; name: string | null }> => { const r = await ask<DateReply>('belluh-agent', { action: 'dates_place', place }); return { found: typeof r?.found === 'boolean' ? r.found : null, name: r?.name ?? null }; },
  start: (me: string, form: DateForm) => agent(me, { action: 'dates_start', ...form }),
  answer: (me: string, night: string, answer: Answer, hint: Hint | null = null) => agent(me, { action: 'dates_answer', night_id: night, answer, ...(hint ? { hint } : {}) }),
  felt: (me: string, night: string, felt: Felt) => agent(me, { action: 'dates_felt', night_id: night, felt }),
  pause: (me: string, paused: boolean) => agent(me, { action: 'dates_pause', paused }),
  booked: (me: string, night: string) => agent(me, { action: 'dates_booked', night_id: night }),
  call: (me: string, night: string) => agent(me, { action: 'dates_call', night_id: night }),
};

/** Duo. Cards are only ever typed on Stripe's page. */
export const duo = {
  status: async (): Promise<PayView | null> => (await ask<{ pay?: PayView }>('belluh-pay', { action: 'status' }))?.pay ?? null,
  checkout: (every: 'month' | 'year' | 'ever') => ask<{ url?: string; already?: true; error?: string }>('belluh-pay', { action: 'checkout', every }),
  done: (session: string) => ask<{ done?: boolean; pay?: PayView }>('belluh-pay', { action: 'done', session }),
  /** A year someone gave them (src/lib/gift.ts), opened for the two of them. Null when the server can't be reached. */
  open: (code: string) => ask<{ state?: 'open' | 'later' | 'opened' | 'unpaid' | 'gone' | 'unknown'; from?: string }>('belluh-gift', { action: 'open', code }),
  stop: async (): Promise<PayView | null> => (await ask<{ pay?: PayView }>('belluh-pay', { action: 'stop' }))?.pay ?? null,
  keep: async (): Promise<PayView | null> => (await ask<{ pay?: PayView }>('belluh-pay', { action: 'keep' }))?.pay ?? null,
  portal: async (): Promise<string | null> => (await ask<{ url?: string }>('belluh-pay', { action: 'portal' }))?.url ?? null,
};
