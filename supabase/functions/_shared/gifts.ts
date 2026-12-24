// A year of Duo, given by anyone to any two people: paid once on Stripe's page, and a link that whoever holds it can open,
// once. No account is needed to give one. It never renews. Nothing is on until the money is there, and what Stripe says
// when asked is the only thing that counts as paid or given back (docs/payments.md, "Gifts").
import { checkoutLocale, covers, GIFT, stripe, subsOf, type Sub } from './pay.ts';
import { wordsIdOf } from './datewords.ts';
import { GIFT_USD, minor } from './prices.ts';

/** Letters and digits nobody mistakes for each other, 99 bits of them */
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
export const isCode = (v: unknown): v is string => typeof v === 'string' && /^[a-z2-9]{20}$/.test(v);
export function newCode(): string {
  const out: string[] = [];
  // A byte past the last whole run of the alphabet would favor its first letters, so it's thrown again
  while (out.length < 20) for (const b of crypto.getRandomValues(new Uint8Array(32))) if (b < 248 && out.length < 20) out.push(LETTERS[b % 31]);
  return out.join('');
}

const PATHS: Record<string, string> = { en: '', ja: '/ja', ko: '/ko', zh: '/zh', fr: '/fr', it: '/it', de: '/de', es: '/es', 'es-MX': '/es-mx', pt: '/pt', 'pt-PT': '/pt-pt' };
/** Where the site speaks this language */
export const sitePath = (tag: string | null | undefined): string => PATHS[wordsIdOf(tag)] ?? '';
export const giftLink = (origin: string, tag: string | null, code: string): string => `${origin}${sitePath(tag)}/gift?g=${code}`;

export interface Gift {
  id: string; code: string | null; look: number; lang: string | null; partner_one: string; partner_two: string; giver_name: string; giver_email: string; note: string; occasion: string;
  delivery: string; mailing_address: string | null; deliver_on: string | null; status: string; session_id: string | null; currency: string | null; amount: number | null;
  paid_at: string | null; refunded_at: string | null; opened_by: string | null; opened_at: string | null;
}

/** What the checkout is told. The receipt Stripe emails the giver carries the link, so it can't be lost with a closed tab;
 *  what has to be mailed is on the payment, where whoever mails it will see it. */
export function giftFields(g: Pick<Gift, 'id' | 'partner_one' | 'partner_two' | 'giver_name' | 'giver_email' | 'note' | 'delivery' | 'mailing_address' | 'deliver_on'> & { code: string }, o: { origin: string; tag: string | null; tax?: boolean }): Record<string, unknown> {
  const link = giftLink(o.origin, o.tag, g.code), mail = g.delivery === 'card_to_them' || g.delivery === 'card_to_giver';
  return {
    mode: 'payment', client_reference_id: g.id, customer_email: g.giver_email,
    line_items: [{ quantity: 1, price_data: { currency: 'usd', unit_amount: minor(GIFT_USD, 'USD'), product: GIFT } }],
    metadata: { gift: g.id },
    payment_intent_data: {
      receipt_email: g.giver_email, description: `A year of Belluh for ${g.partner_one} & ${g.partner_two}. Their link: ${link}`,
      metadata: { gift: g.id, ...(mail ? { mail_to: g.delivery === 'card_to_them' ? 'them' : 'the giver', address: g.mailing_address, ...(g.deliver_on ? { by: g.deliver_on } : {}), card: `${g.note} ${g.giver_name}`.slice(0, 480) } : {}) },
    },
    adaptive_pricing: { enabled: false }, ...(o.tax ? { automatic_tax: { enabled: true } } : {}),
    allow_promotion_codes: true, locale: checkoutLocale(o.tag),
    success_url: `${link}&s={CHECKOUT_SESSION_ID}`, cancel_url: `${o.origin}${sitePath(o.tag)}/give`,
  };
}

/** What an event says about a gift: a checkout to look at, or a charge that was given back */
export function giftOf(event: any): { session: string } | { charge: string } | null {
  const o = event?.data?.object, type = String(event?.type ?? '');
  if (typeof o?.metadata?.gift !== 'string') return null;
  if (type.startsWith('checkout.session.') && o.mode === 'payment' && /^cs_\w+$/.test(o.id)) return { session: o.id };
  if (type === 'charge.refunded' && /^(ch|py)_\w+$/.test(o.id)) return { charge: o.id };
  return null;
}

/** A year from today, on the same day; February 29 becomes the 28th */
export function yearFrom(now: Date): Date {
  const d = new Date(now); d.setUTCFullYear(d.getUTCFullYear() + 1);
  if (d.getUTCMonth() !== now.getUTCMonth()) d.setUTCDate(0);
  return d;
}

export type GiftState = 'ready' | 'opened' | 'unpaid' | 'gone';
export const stateOf = (g: Pick<Gift, 'paid_at' | 'opened_at' | 'refunded_at'>): GiftState => (g.refunded_at ? 'gone' : g.opened_at ? 'opened' : g.paid_at ? 'ready' : 'unpaid');

/** One that isn't marked paid is asked about at Stripe first: whoever it's for shouldn't have to wait for a webhook, and
 *  whoever gave it may have closed the tab before coming back */
async function byCode(db: any, code: string): Promise<Gift | null> {
  const read = async (): Promise<Gift | null> => (await db.from('gift_orders').select('*').eq('code', code).maybeSingle()).data ?? null;
  const g = await read();
  return g && !g.paid_at && g.session_id && await settleGift(db, g.session_id).catch(() => false) ? read() : g;
}

/** Reads a checkout from Stripe and, if the money is there, marks its gift paid. Any number of times: only the first counts. */
export async function settleGift(db: any, sessionId: string): Promise<boolean> {
  if (!/^cs_[A-Za-z0-9_]{8,200}$/.test(sessionId)) return false;
  const s = await stripe('GET', `checkout/sessions/${sessionId}`), id = s?.metadata?.gift;
  if (s?.mode !== 'payment' || s?.status !== 'complete' || s?.payment_status === 'unpaid' || typeof id !== 'string') return false;
  const { error } = await db.from('gift_orders').update({ paid_at: new Date().toISOString(), status: 'paid', session_id: s.id, currency: String(s.currency ?? 'usd').toUpperCase().slice(0, 3), amount: Math.max(0, Math.round(Number(s.amount_total) || 0)) }).eq('id', id).is('paid_at', null);
  if (error) throw new Error(`gift ${error.code}`);
  return true;
}

/** The money went back, all of it: a gift that's still closed can't be opened, and one that's open ends */
export async function returnGift(db: any, chargeId: string): Promise<void> {
  const c = await stripe('GET', `charges/${chargeId}`), id = c?.metadata?.gift;
  if (c?.refunded !== true || typeof id !== 'string') return;
  const now = new Date().toISOString();
  const { error } = await db.from('gift_orders').update({ refunded_at: now, status: 'cancelled' }).eq('id', id).is('refunded_at', null);
  if (error) throw new Error(`gift ${error.code}`);
  await db.from('subscriptions').update({ status: 'canceled', paid_until: now, updated_at: now }).eq('id', `gift_${id}`);
}

/** What the link shows whoever holds it */
export async function seeGift(db: any, code: string): Promise<{ state: GiftState; from: string; one: string; two: string; note: string; look: number; mail: boolean } | null> {
  const g = await byCode(db, code);
  return g && { state: stateOf(g), from: g.giver_name, one: g.partner_one, two: g.partner_two, note: g.note, look: g.look, mail: g.delivery.startsWith('card_') };
}

/** Opens it for the two of them. `later`: one of them already pays, so the link keeps until that ends. */
export async function openGift(db: any, o: { user: string; partner: string | null; code: string }, now = new Date()): Promise<{ state: 'open' | 'later' | GiftState | 'unknown'; from?: string; until?: string }> {
  const g = await byCode(db, o.code), both = o.partner ? [o.user, o.partner] : [o.user];
  if (!g) return { state: 'unknown' };
  const subs = await subsOf(db, both), mine = subs.find(s => s.id === `gift_${g.id}`);
  if (mine && covers(mine, now)) return { state: 'open', from: g.giver_name, until: mine.paid_until ?? undefined };
  const state = stateOf(g);
  if (state !== 'ready') return { state };
  if (subs.some(s => covers(s, now))) return { state: 'later', from: g.giver_name };
  // The first to get here has it: the update answers with a row only once
  const { data: won } = await db.from('gift_orders').update({ opened_by: o.user, opened_at: now.toISOString(), status: 'redeemed' }).eq('id', g.id).is('opened_at', null).is('refunded_at', null).select('id');
  if (!won?.length) return { state: 'opened' };
  const until = yearFrom(now).toISOString();
  const sub: Sub = { id: `gift_${g.id}`, payer: o.user, customer: 'gift', status: 'active', every: 'year', currency: g.currency ?? 'USD', amount: g.amount ?? 0, paid_until: until, ending: true };
  const { error } = await db.from('subscriptions').insert(sub);
  if (error) {
    await db.from('gift_orders').update({ opened_by: null, opened_at: null, status: 'paid' }).eq('id', g.id);
    throw new Error(`gift not opened ${error.code}`);
  }
  return { state: 'open', from: g.giver_name, until };
}
