// Duo, paid through Stripe Checkout: one subscription, by one of them, covers both. Belluh never sees a card. Everything
// here is off until there's a key, and while it's off nothing is limited and nobody is asked to pay. The key is in the
// environment (STRIPE_SECRET_KEY), or it was handed over on belluh.com/numbers (handed.ts). The price comes from
// prices.ts, the file the website reads, so what's shown is what's charged.
//
// What Stripe says is always read back from Stripe: a webhook or a return from checkout only tells us which subscription
// to look up, so an event out of order, sent twice or made up changes nothing. The pure parts are unit-tested in Node
// (tests/pay.test.ts).

import { duoIn, minor, money } from './prices.ts';
import { countryOfZone } from './zones.ts';
import type { PayView } from './dates.ts';
import { handed, heldKey } from './handed.ts';

const env = (k: string) => { try { return (globalThis as any).Deno?.env.get(k) || undefined; } catch { return undefined; } };
const API = () => env('STRIPE_API_BASE') ?? 'https://api.stripe.com';
export const VERSION = '2026-12-16.endive';
const PRODUCT = 'belluh_duo';
/** A year of it as a gift (gifts.ts). One that's been opened is kept among the subscriptions as gift_<its id>: nothing at
 *  Stripe renews it, so it's theirs until its last day and not a day longer. */
export const GIFT = 'belluh_gift';
export const isGift = (id: string): boolean => id.startsWith('gift_');
/** Until day 999,999: paid once, kept among the subscriptions as ever_<the payment>, with nothing at Stripe that renews it and no last day (docs/payments.md, "Once") */
export const EVER = 'belluh_ever';
export const isEver = (id: string): boolean => id.startsWith('ever_');
/** One of a place's first hundred (docs/day.md, "A place"): the same, at nothing */
export const isSeat = (id: string): boolean => id.startsWith('ever_seat_');

const key = (): string | undefined => env('STRIPE_SECRET_KEY') ?? heldKey('stripe')?.key;
/** Whether there's a key. Everything that talks to Stripe asks this first, because it's what looks up one that was handed over. */
export async function paymentsOn(db: any): Promise<boolean> { if (env('STRIPE_SECRET_KEY')) return true; await handed(db); return !!key(); }
/** What Stripe signs its events with: the environment's, for the environment's key, or the one that came with a key that was handed over */
export const hookSecret = (): string | undefined => (env('STRIPE_SECRET_KEY') ? env('STRIPE_WEBHOOK_SECRET') : heldKey('stripe')?.hook);

/** Where Duo isn't sold yet: the European Economic Area, where a subscription bought online needs a way to cancel and to
 *  withdraw without signing in, confirmed by email, and Belluh can't send email yet (docs/payments.md). Until STRIPE_EU=1
 *  nobody there is asked to pay, and nothing stops for them. */
const EEA = new Set('AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IS IT LI LT LU LV MT NL NO PL PT RO SE SI SK'.split(' '));
export const soldIn = (country: string): boolean => !EEA.has(country) || env('STRIPE_EU') === '1';
/** The same, for someone we know by their phone's clock: most small countries aren't ones Belluh knows by name (region.ts
 *  calls them the US), and Croatia is as much in the EEA as Germany */
export const soldAt = (country: string, tz: string | null | undefined): boolean => soldIn(country) && soldIn(countryOfZone(tz) ?? country);

export type Term = 'month' | 'year' | 'ever';
export interface Sub { id: string; payer: string | null; customer: string; status: string; every: Term; currency: string; amount: number; paid_until: string | null; ending: boolean }

/** Nested values as Stripe's form fields: { line_items: [{ quantity: 1 }] } → line_items[0][quantity]=1 */
export function fields(o: Record<string, unknown>, prefix = ''): [string, string][] {
  return Object.entries(o).flatMap(([k, v]): [string, string][] => {
    const key = prefix ? `${prefix}[${k}]` : k;
    if (v === undefined || v === null) return [];
    if (typeof v === 'object') return fields(v as Record<string, unknown>, key);
    return [[key, String(v)]];
  });
}

/** A subscription as we keep it. The end of the paid period sits on its item since Stripe's 2025-03-31 version. */
export function readSub(s: any): Sub | null {
  if (typeof s?.id !== 'string' || !/^sub_\w+$/.test(s.id)) return null;
  const item = s.items?.data?.[0], price = item?.price ?? s.plan, end = Number(item?.current_period_end ?? s.current_period_end);
  const cancelAt = Number(s.cancel_at), over = s.status === 'canceled' ? Number(s.ended_at ?? s.canceled_at) : NaN;
  const until = Number.isFinite(over) && over > 0 ? over : Number.isFinite(end) && end > 0 ? end : NaN;
  const user = s.metadata?.user;
  return {
    id: s.id, payer: typeof user === 'string' && /^[0-9a-f-]{36}$/i.test(user) ? user : null,
    customer: typeof s.customer === 'string' ? s.customer : String(s.customer?.id ?? ''),
    status: String(s.status ?? 'unknown').slice(0, 40), every: price?.recurring?.interval === 'year' || price?.interval === 'year' ? 'year' : 'month',
    currency: String(price?.currency ?? s.currency ?? 'usd').toUpperCase().slice(0, 3), amount: Math.max(0, Math.round(Number(price?.unit_amount ?? price?.amount ?? 0)) || 0),
    paid_until: Number.isFinite(until) ? new Date(until * 1000).toISOString() : null,
    ending: s.cancel_at_period_end === true || (cancelAt > 0 && s.status !== 'canceled'),
  };
}

/** Theirs now? A renewal that fails gets a week to be put right before anything stops. Stripe has already moved the
 *  period on by then, so the week counts from where that period began. */
export function covers(s: Pick<Sub, 'status' | 'paid_until' | 'every'> & { id?: string }, now = new Date()): boolean {
  if (s.id && isEver(s.id)) return s.status === 'active';
  if (s.id && isGift(s.id)) return s.status === 'active' && !!s.paid_until && now.getTime() < Date.parse(s.paid_until);
  if (s.status === 'active' || s.status === 'trialing') return true;
  if (s.status !== 'past_due' || !s.paid_until) return false;
  return now.getTime() - (Date.parse(s.paid_until) - (s.every === 'year' ? 365 : 30) * 86_400_000) < 8 * 86_400_000;
}

/** A year is long enough to forget: two to four weeks before a yearly renewal, and once a year when it's monthly, whoever
 *  pays is told what it costs and how to stop (California and others ask for it too). */
export function remindNow(s: Pick<Sub, 'status' | 'ending' | 'every' | 'paid_until'> & { created_at: string; reminded_at?: string | null }, now = new Date()): boolean {
  if (s.status !== 'active' || s.ending || !s.paid_until) return false;
  const day = 86_400_000, left = (Date.parse(s.paid_until) - now.getTime()) / day, since = (now.getTime() - Date.parse(s.reminded_at ?? s.created_at)) / day;
  return s.every === 'year' ? left >= 14 && left <= 30 && (!s.reminded_at || since > 60) : left >= 1 && since > 340;
}

/** Stripe's signature on a webhook: HMAC-SHA256 of "time.body", at most five minutes old */
export async function signed(body: string, header: string | null, secret: string, now = Date.now()): Promise<boolean> {
  const parts = (header ?? '').split(',').map(p => p.split('=')), t = parts.find(p => p[0] === 't')?.[1], sigs = parts.filter(p => p[0] === 'v1').map(p => p[1] ?? '');
  if (!t || !/^\d+$/.test(t) || !sigs.length || Math.abs(now / 1000 - Number(t)) > 300) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${body}`)))].map(b => b.toString(16).padStart(2, '0')).join('');
  return sigs.some(s => s.length === mac.length && [...s].reduce((d, c, i) => d | (c.charCodeAt(0) ^ mac.charCodeAt(i)), 0) === 0);
}

/** The subscription an event is about, whatever kind of event it is */
export function subOf(event: any): string | null {
  const o = event?.data?.object, type = String(event?.type ?? '');
  const id = type.startsWith('customer.subscription.') ? o?.id
    : type.startsWith('checkout.session.') ? o?.subscription
    : type.startsWith('invoice.') ? o?.parent?.subscription_details?.subscription ?? o?.subscription : null;
  const s = typeof id === 'string' ? id : id?.id;
  return typeof s === 'string' && /^sub_\w+$/.test(s) ? s : null;
}

const LOCALES = ['de', 'en', 'en-GB', 'es', 'es-419', 'fr', 'fr-CA', 'it', 'ja', 'ko', 'pt', 'pt-BR', 'zh'];
/** The checkout in the language they read Belluh in */
export function checkoutLocale(tag: string | null | undefined): string {
  const [lang, region] = (tag ?? '').split('-');
  if (lang === 'es' && region && region !== 'ES') return 'es-419';
  if (lang === 'pt') return region === 'PT' ? 'pt' : 'pt-BR';
  return LOCALES.includes(`${lang}-${region}`) ? `${lang}-${region}` : LOCALES.includes(lang) ? lang : 'auto';
}

/** Where someone may be sent back to after paying: Belluh's own addresses only */
export function homeOrigin(origin: string | null | undefined): string {
  const o = (origin ?? '').replace(/\/$/, '');
  return /^https:\/\/((www\.)?belluh\.com|belluh(-next)?\.placetta\.pages\.dev|belluh-now\.pages\.dev)$/.test(o) || (!!env('STRIPE_API_BASE') && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(o)) ? o : 'https://belluh.com';
}

/** Everything the checkout is told: one price for two people, in their money, and who it's for */
export function checkoutFields(o: { user: string; email: string | null; customer: string | null; country: string; tag: string | null; every: Term; origin: string; tax?: boolean }): Record<string, unknown> {
  const duo = duoIn(o.country);
  return {
    mode: 'subscription', client_reference_id: o.user,
    ...(o.customer ? { customer: o.customer } : o.email ? { customer_email: o.email } : {}),
    line_items: [{ quantity: 1, price_data: { currency: duo.currency.toLowerCase(), unit_amount: minor(o.every === 'year' ? duo.year : duo.month, duo.currency), recurring: { interval: o.every }, product: PRODUCT } }],
    metadata: { user: o.user }, subscription_data: { metadata: { user: o.user } },
    adaptive_pricing: { enabled: false },                    // the price is already in their money
    ...(o.tax ? { automatic_tax: { enabled: true }, ...(o.customer ? { customer_update: { address: 'auto' } } : {}) } : {}),
    allow_promotion_codes: true, locale: checkoutLocale(o.tag),
    success_url: `${o.origin}/?duo={CHECKOUT_SESSION_ID}`, cancel_url: `${o.origin}/?duo=later`,
  };
}

/** The same for the one that's paid once. Stripe makes a receipt and a customer for it, so both can be found again on its own page. */
export function everFields(o: Omit<Parameters<typeof checkoutFields>[0], 'every'>): Record<string, unknown> {
  const duo = duoIn(o.country);
  return {
    mode: 'payment', client_reference_id: o.user, ...(o.customer ? { customer: o.customer } : { ...(o.email ? { customer_email: o.email } : {}), customer_creation: 'always' }),
    line_items: [{ quantity: 1, price_data: { currency: duo.currency.toLowerCase(), unit_amount: minor(duo.ever, duo.currency), product: EVER } }],
    metadata: { ever: o.user }, payment_intent_data: { metadata: { ever: o.user } }, invoice_creation: { enabled: true }, adaptive_pricing: { enabled: false },
    ...(o.tax ? { automatic_tax: { enabled: true }, ...(o.customer ? { customer_update: { address: 'auto' } } : {}) } : {}),
    allow_promotion_codes: true, locale: checkoutLocale(o.tag), success_url: `${o.origin}/?duo={CHECKOUT_SESSION_ID}`, cancel_url: `${o.origin}/?duo=later`,
  };
}
/** What an event says about one of those: a checkout to look at, or a charge that was given back */
export function everOf(event: any): { session: string } | { charge: string } | null {
  const o = event?.data?.object, type = String(event?.type ?? ''); if (typeof o?.metadata?.ever !== 'string') return null;
  if (type.startsWith('checkout.session.') && o.mode === 'payment' && /^cs_\w+$/.test(o.id)) return { session: o.id };
  return type === 'charge.refunded' && /^(ch|py)_\w+$/.test(o.id) ? { charge: o.id } : null;
}

// ---------- Talking to Stripe ----------

/** `as`: another key than the one everything's sold with, for whoever hands one over (belluh-keys) */
export async function stripe(method: 'GET' | 'POST' | 'DELETE', path: string, body?: Record<string, unknown>, once?: string, as?: string): Promise<any> {
  const res = await fetch(`${API()}/v1/${path}`, {
    method, signal: AbortSignal.timeout(20_000),
    headers: { Authorization: `Bearer ${as ?? key()}`, 'Stripe-Version': VERSION, ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}), ...(once ? { 'Idempotency-Key': once } : {}) },
    ...(body ? { body: new URLSearchParams(fields(body)).toString() } : {}),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    // The message can quote what was sent, so only the kind of error is logged
    console.error('stripe', method, path.split('/')[0], res.status, json?.error?.type, json?.error?.code);
    throw Object.assign(new Error(json?.error?.code ?? `stripe ${res.status}`), { status: res.status, code: json?.error?.code });
  }
  return json;
}

const PRODUCTS: Record<string, { name: string; description: string }> = {
  [PRODUCT]: { name: 'Belluh Duo', description: 'For the two of you: dates planned for you both, and Bella whenever you want her.' },
  [EVER]: { name: 'Belluh Duo, until day 999,999', description: 'For the two of you, paid once: dates planned for you both, and Bella whenever you want her. It does not renew and it does not end, for as long as there is a Belluh.' },
  [GIFT]: { name: 'A year of Belluh, as a gift', description: 'For two people: a year of dates planned for them both, and Bella whenever they want her. Paid once. It does not renew.' },
};
let made: Record<string, Promise<void> | null> = {}, madeFor: string | undefined;
const idOf = (x: any): string => (typeof x === 'string' ? x : String(x?.id ?? ''));
/** What's being sold, in the Stripe account under a name of its own, made the first time it's needed */
export function ensureProduct(id = PRODUCT): Promise<void> {
  if (madeFor !== key()) { made = {}; desk = null; madeFor = key(); }   // another account has to have them made again
  return made[id] ??= makeProduct(id).catch(e => { made[id] = null; throw e; });
}
export async function makeProduct(id: string, as?: string): Promise<void> {
  try { await stripe('GET', `products/${id}`, undefined, undefined, as); return; } catch (e: any) { if (e.status !== 404) throw e; }
  try { await stripe('POST', 'products', { id, ...PRODUCTS[id] }, undefined, as); }
  catch (e: any) { if (e.code !== 'resource_already_exists') throw e; }
}
export const SOLD = [PRODUCT, EVER, GIFT];

let desk: Promise<string> | null = null;
/** What someone can do on Stripe's own page: change the card, see receipts, cancel there too. Made once per Stripe
 *  account and found again by its mark, so nothing has to be set up by hand first. */
function ensurePortal(): Promise<string> {
  desk ??= (async () => {
    const all = await stripe('GET', 'billing_portal/configurations?active=true&limit=100');
    const had = (Array.isArray(all?.data) ? all.data : []).find((c: any) => c?.metadata?.belluh === 'duo');
    return String((had ?? await stripe('POST', 'billing_portal/configurations', {
      metadata: { belluh: 'duo' }, default_return_url: 'https://belluh.com/?tab=me',
      business_profile: { privacy_policy_url: 'https://belluh.com/privacy', terms_of_service_url: 'https://belluh.com/terms' },
      features: {
        payment_method_update: { enabled: true }, invoice_history: { enabled: true }, subscription_cancel: { enabled: true, mode: 'at_period_end' },
        customer_update: { enabled: true, allowed_updates: ['email', 'address', 'tax_id'] },
      },
    })).id);
  })().catch(e => { desk = null; throw e; });
  return desk;
}

/** Subscriptions these people pay for, newest first */
export async function subsOf(db: any, ids: string[]): Promise<(Sub & { created_at: string })[]> {
  const { data } = await db.from('subscriptions').select('*').in('payer', ids).order('created_at', { ascending: false }).limit(10);
  return data ?? [];
}

/** Reads a subscription from Stripe and keeps what it says. `payer` is only for the first time, before it's on record. */
export async function syncSub(db: any, id: string, payer: string | null = null): Promise<Sub | null> {
  const s = readSub(await stripe('GET', `subscriptions/${id}`));
  if (!s) return null;
  const { data: had } = await db.from('subscriptions').select('payer').eq('id', s.id).maybeSingle();
  let who = had?.payer ?? s.payer ?? payer;
  if (who && !had) { const { data: p } = await db.from('profiles').select('id').eq('id', who).maybeSingle(); if (!p) who = null; }
  const { error } = await db.from('subscriptions').upsert({ ...s, payer: who, updated_at: new Date().toISOString() }, { onConflict: 'id' });
  if (error) { console.error('subscription', error.code, error.message); return null; }
  return { ...s, payer: who };
}

/** Reads a checkout from Stripe and, if the money is there, it's theirs. Any number of times: it's one row. Whatever either of them still pays by the month or the year isn't renewed. */
export async function settleEver(db: any, sessionId: string): Promise<boolean> {
  if (!/^cs_[A-Za-z0-9_]{8,200}$/.test(sessionId)) return false;
  const s = await stripe('GET', `checkout/sessions/${sessionId}`), user = s?.metadata?.ever, paid = idOf(s?.payment_intent) || sessionId;
  if (s?.mode !== 'payment' || s?.status !== 'complete' || s?.payment_status === 'unpaid' || typeof user !== 'string' || !/^[0-9a-f-]{36}$/i.test(user)) return false;
  const { data: p } = await db.from('profiles').select('id').eq('id', user).maybeSingle(); if (!p) return false;
  const row: Sub = { id: `ever_${paid}`.slice(0, 120), payer: user, customer: idOf(s.customer).slice(0, 120) || 'once', status: 'active', every: 'ever', currency: String(s.currency ?? 'usd').toUpperCase().slice(0, 3), amount: Math.max(0, Math.round(Number(s.amount_total) || 0)), paid_until: null, ending: true };
  const { data: new_, error } = await db.from('subscriptions').upsert(row, { onConflict: 'id', ignoreDuplicates: true }).select('id'); if (error) throw new Error(`ever ${error.code}`);
  const { data: ties } = new_?.length ? await db.from('partner_connections').select('user_id, partner_id').eq('status', 'connected').or(`user_id.eq.${user},partner_id.eq.${user}`) : { data: null };
  if (new_?.length) for (const x of await subsOf(db, [...new Set([user, ...(ties ?? []).flatMap((c: any) => [c.user_id, c.partner_id])])])) if (!isGift(x.id) && !isEver(x.id) && covers(x) && !x.ending) { try { await stripe('POST', `subscriptions/${x.id}`, { cancel_at_period_end: true }); await syncSub(db, x.id); } catch (e) { console.error('ever: still renews', String((e as Error)?.message ?? e).slice(0, 80)); } }
  return true;
}
/** The money went back, all of it */
export async function returnEver(db: any, chargeId: string): Promise<void> {
  const c = await stripe('GET', `charges/${chargeId}`); if (c?.refunded !== true || typeof c?.metadata?.ever !== 'string') return;
  const now = new Date().toISOString(), { error } = await db.from('subscriptions').update({ status: 'canceled', paid_until: now, updated_at: now }).eq('id', `ever_${idOf(c.payment_intent)}`); if (error) throw new Error(`ever ${error.code}`);
}

async function seatOf(db: any, me: string): Promise<{ n: number; name: string } | null> { const { data } = await db.from('place_seats').select('n, places(name)').or(`user_a.eq.${me},user_b.eq.${me}`).limit(1); const s = data?.[0]; return s?.places?.name ? { n: s.n, name: s.places.name } : null; }
/** Where the two of them stand. With payments off, everyone has everything. */
export async function payView(db: any, me: string, partner: string | null, country: string, tag: string | null, sold = soldIn(country)): Promise<PayView> {
  const p = duoIn(country), t = tag ?? 'en-US', any = await paymentsOn(db), on = any && sold;
  const base: PayView = { on, duo: false, mine: false, month: money(p.month, p.currency, t), year: money(p.year, p.currency, t), ever: money(p.ever, p.currency, t), aDay: p.aDay === null ? null : money(p.aDay, p.currency, t), every: null, paid: null, until: null, ending: false, failed: false };
  if (!any) return { ...base, seat: await seatOf(db, me) };
  const all = (await subsOf(db, partner ? [me, partner] : [me])).filter(x => covers(x)), s = all.find(x => isEver(x.id)) ?? all[0];
  if (!s) return base;
  const whole = minor(1, s.currency) === 1;
  const gift = isGift(s.id) ? (await db.from('gift_orders').select('giver_name').eq('id', s.id.slice(5)).maybeSingle()).data?.giver_name ?? '' : null;
  return { ...base, on: true, duo: true, gift, seat: isSeat(s.id) ? await seatOf(db, me) : null, mine: s.payer === me, every: s.every, paid: money(whole ? s.amount : s.amount / 100, s.currency, t), until: s.paid_until, ending: s.ending, failed: s.status === 'past_due' };
}

/** The checkout page for this person, or null when one of them already pays */
export async function startCheckout(db: any, o: { user: string; partner: string | null; email: string | null; country: string; tag: string | null; every: Term; origin: string }): Promise<{ url: string } | { already: true }> {
  const subs = await subsOf(db, o.partner ? [o.user, o.partner] : [o.user]);
  // Whoever has it by the month or the year can still have it for good
  if (subs.some(s => covers(s) && (o.every !== 'ever' || isEver(s.id)))) return { already: true };
  await ensureProduct(o.every === 'ever' ? EVER : PRODUCT);
  const customer = subs.find(s => s.payer === o.user && /^cus_/.test(s.customer))?.customer ?? null, tax = env('STRIPE_TAX') === '1';
  const make = (c: string | null) => stripe('POST', 'checkout/sessions', o.every === 'ever' ? everFields({ ...o, customer: c, tax }) : checkoutFields({ ...o, customer: c, tax }));
  // A customer from an earlier subscription may be gone, or be in another currency: then it's a new one
  const session = await make(customer).catch(e => { if (!customer) throw e; return make(null); });
  if (typeof session?.url !== 'string' || !/^https?:\/\//.test(session.url)) throw new Error('no checkout url');
  return { url: session.url };
}

/** Back from the checkout: their own, finished session, looked up at Stripe, so it's on at once and not when a webhook comes */
export async function finishCheckout(db: any, user: string, sessionId: string): Promise<boolean> {
  if (!/^cs_[A-Za-z0-9_]{8,200}$/.test(sessionId)) return false;
  const s = await stripe('GET', `checkout/sessions/${sessionId}`);
  if (s?.client_reference_id !== user || s?.status !== 'complete') return false;
  if (s.mode === 'payment') return s.metadata?.ever === user && settleEver(db, sessionId);
  const id = typeof s.subscription === 'string' ? s.subscription : s.subscription?.id;
  return !!id && !!(await syncSub(db, id, user));
}

/** Stops at the end of what's paid, or takes that back. One tap, by whoever pays. */
export async function setEnding(db: any, user: string, ending: boolean): Promise<Sub | null> {
  const s = (await subsOf(db, [user])).find(x => covers(x) && !isGift(x.id) && !isEver(x.id));
  if (!s) return null;
  await stripe('POST', `subscriptions/${s.id}`, { cancel_at_period_end: ending });
  return syncSub(db, s.id);
}

/** Cards and receipts, on Stripe's own page */
export async function portal(db: any, user: string, origin: string, tag: string | null): Promise<string | null> {
  const s = (await subsOf(db, [user])).find(x => /^cus_/.test(x.customer));
  if (!s) return null;
  const p = await stripe('POST', 'billing_portal/sessions', { configuration: await ensurePortal(), customer: s.customer, return_url: `${origin}/?tab=me`, locale: checkoutLocale(tag) });
  return typeof p?.url === 'string' ? p.url : null;
}

/** When someone deletes their account, what they pay for stops now. Nothing is ever charged to an account that's gone. */
export async function stopAll(db: any, user: string): Promise<void> {
  if (!(await paymentsOn(db))) return;
  for (const s of await subsOf(db, [user])) if (!isGift(s.id) && !isEver(s.id) && s.status !== 'canceled' && s.status !== 'incomplete_expired') await stripe('DELETE', `subscriptions/${s.id}`);
}
