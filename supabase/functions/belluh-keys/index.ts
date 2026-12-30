// Belluh can take money a minute after whoever runs it pastes a key on belluh.com/numbers (docs/payments.md, "Switch it on"). It opens with that page's own key, which the database knows
// the hash of, and it never gives a key back. Deploy with: supabase functions deploy belluh-keys --no-verify-jwt   (there's no sign-in to check: the page's key is the check)
//
// POST { k, action: 'look' }                      → { on, by, name, … }        where it stands
//      { k, action: 'hand', key: 'sk_live_…' }    → the same, or { no: why }   Stripe is asked whose it is, told where to send its events, and given the three things that are sold
//      { k, action: 'off' }                       → the same, or { no: 'paying' }
//      { k, action: 'try' }                       → { url }                    a checkout with a test key: nobody is asked to pay with one, it's for whoever runs Belluh to walk through
//      { k, action: 'tried', session }            → { paid, heard }            and what came of it, at Stripe and here
//
// Real money goes to one Stripe account. Once it has, this page can't send it to another one, whoever has the page's key: that takes GitHub.

import { db } from '../_shared/agentdb.ts';
import { forget, handed, heldKey, shut, type Handed } from '../_shared/handed.ts';
import { checkoutFields, homeOrigin, makeProduct, SOLD, stripe, VERSION } from '../_shared/pay.ts';
import { register, unregister } from '../_shared/stripehook.ts';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const why = (e: any): string => (e?.status === 401 ? 'unknown' : e?.status === 403 ? 'may' : 'down'), row = async (name: string) => (await db.from('server_keys').select('*').eq('name', name).maybeSingle()).data as any;
const github = () => !!Deno.env.get('STRIPE_SECRET_KEY'), nameOf = (a: any): string => String(a?.settings?.dashboard?.display_name || a?.business_profile?.name || a?.email || '').slice(0, 80);
const payers = async (): Promise<number> => (await db.from('subscriptions').select('id', { count: 'exact', head: true }).like('id', 'sub_%').in('status', ['active', 'trialing', 'past_due'])).count ?? 0;

async function stands() {
  const [live, test, paying] = await Promise.all([row('stripe'), row('stripe_test'), payers()]), by = github() ? 'github' : live?.shut ? 'here' : null, a = by === 'github' ? await stripe('GET', 'account').catch(() => null) : null;
  return { on: !!by, by, name: a ? nameOf(a) : by ? live.said?.name ?? '' : '', account: a ? String(a.id ?? '').slice(-6) : by ? live.said?.account ?? '' : '', since: by === 'here' ? live.said?.since ?? null : null, heard: by === 'here' ? live.heard_at : null, was: !by && live?.bound ? live.said?.name ?? '' : null, paying, test: test?.shut ? { name: test.said?.name ?? '', heard: test.heard_at } : null };
}

async function hand(key: string): Promise<string | null> {
  if (/^pk_/.test(key)) return 'publishable'; if (!/^[sr]k_(live|test)_\w{8,250}$/.test(key)) return 'shape'; if (github()) return 'github';
  const live = /^.k_live_/.test(key), name = live ? 'stripe' : 'stripe_test', had = await row(name); let who: any, hook: { hook: string; hookId: string };
  try { who = await stripe('GET', 'account', undefined, undefined, key); } catch (e) { return why(e); } if (typeof who?.id !== 'string' || !/^acct_\w+$/.test(who.id)) return 'down';
  if (live && had?.bound && had.bound !== who.id) return 'account'; if (live && who.charges_enabled === false) return 'charges';
  await handed(db); const kept = had?.said?.account === who.id.slice(-6) ? heldKey(name) : null;
  try { hook = await register(key, Deno.env.get('SUPABASE_URL') ?? '', VERSION, kept); for (const p of SOLD) await makeProduct(p, key); } catch (e) { return why(e); }
  const now = new Date().toISOString(), it = { name, shut: await shut({ key, ...hook } satisfies Handed, name), said: { name: nameOf(who), account: who.id.slice(-6), country: String(who.country ?? ''), since: now }, bound: live ? who.id : null, heard_at: null, at: now };
  // Two at once, or somebody else's account: whichever was first stays
  const { data, error } = had ? await db.from('server_keys').update(it).eq('name', name).or(live ? `bound.is.null,bound.eq.${who.id}` : 'bound.is.null').select('name, bound') : await db.from('server_keys').insert(it).select('name');   // PostgREST only filters a change by what it's asked to give back
  if (error || !data?.length) { console.error('belluh-keys kept', error?.code); return error && error.code !== '23505' ? 'down' : 'account'; }
  forget(); return null;
}
async function off(name: 'stripe' | 'stripe_test'): Promise<string | null> {
  if (name === 'stripe' && (github() || await payers())) return github() ? 'github' : 'paying'; forget(); await handed(db); const h = heldKey(name);
  if (h) await unregister(h.key, h.hookId).catch(() => {}); const { error } = await db.from('server_keys').update({ shut: null, heard_at: null, at: new Date().toISOString() }).eq('name', name); forget(); return error ? 'down' : null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS }); if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  let b: any; try { b = await req.json(); } catch { return json({ error: 'Bad JSON' }, 400); }
  const { data: may } = await db.rpc('numbers_key', { p_key: typeof b?.k === 'string' ? b.k : '' }); if (may !== true) return json({ error: 'No such page' }, 404);
  const done = async (no: string | null) => json({ ...(await stands()), ...(no ? { no } : {}) });
  try {
    if (b.action === 'look') return await done(null); if (b.action === 'hand') return await done(await hand(String(b.key ?? '').trim())); if (b.action === 'off') return await done(await off(b.test ? 'stripe_test' : 'stripe'));
    await handed(db); const test = heldKey('stripe_test'); if (!test) return json({ no: 'none' });
    if (b.action === 'try') { const home = `${homeOrigin(req.headers.get('origin'))}/numbers`, s = await stripe('POST', 'checkout/sessions', { ...checkoutFields({ user: 'try', email: null, customer: null, country: 'US', tag: 'en-US', every: 'year', origin: '' }), success_url: `${home}?tried={CHECKOUT_SESSION_ID}`, cancel_url: home }, undefined, test.key); return json({ url: s.url }); }
    if (b.action === 'tried' && /^cs_[A-Za-z0-9_]{8,200}$/.test(String(b.session ?? ''))) { const s = await stripe('GET', `checkout/sessions/${b.session}`, undefined, undefined, test.key), at = (await row('stripe_test'))?.heard_at; return json({ paid: s?.status === 'complete', heard: !!at && Date.parse(at) / 1000 >= Number(s?.created ?? 0) }); }
    return json({ error: 'Unknown action' }, 400);
  } catch (e) { console.error('belluh-keys', String(b.action).slice(0, 12), String((e as Error)?.message ?? e).slice(0, 80)); return json({ no: why(e) }); }
});
