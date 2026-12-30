// A year of Duo, given from the landing page to any two people (../_shared/gifts.ts). Givers don't need an account.
// Validates everything, allows a few gifts per visitor per ten minutes, and keeps no raw IP.
// Deploy with: supabase functions deploy belluh-gift --no-verify-jwt   (opening one checks the sign-in itself)
//
// POST body: { action: 'sold', timezone }  → { sold }         is there one to give, from where they are?
//            { partnerOne, partnerTwo, giverName, giverEmail, occasion, look, note, delivery, address?, deliverOn?, timezone, lang }
//                                          → { ok, id, url }  to Stripe's page. Where it isn't sold, or while payments are
//                                            off, { sold: false } and nothing is kept: nobody would be there to answer
//            { action: 'see', code }       → { gift }         what the link shows
//            { action: 'open', code }      → { state, from?, until? }   signed in: it's theirs, for the two of them

import { db, loadCtx } from '../_shared/agentdb.ts';
import { checkoutLocale, ensureProduct, GIFT, homeOrigin, paymentsOn, soldAt, stripe } from '../_shared/pay.ts';
import { giftFields, isCode, newCode, openGift, seeGift } from '../_shared/gifts.ts';
import { countryOf } from '../_shared/region.ts';

// belluh.placetta.pages.dev is where the site lives until belluh.com's DNS moves (docs/hosting.md)
const ORIGINS = ['https://belluh.com', 'https://www.belluh.com', 'https://belluh.placetta.pages.dev', 'https://belluh-next.placetta.pages.dev', 'http://localhost:5173', 'http://localhost:4173'];
const ours = (o: string) => ORIGINS.includes(o) || /^https:\/\/([a-z0-9-]+\.)?belluh\.pages\.dev$/.test(o) || (!!Deno.env.get('STRIPE_API_BASE') && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(o));
const cors = (origin: string | null) => ({
  'Access-Control-Allow-Origin': origin && ours(origin) ? origin : ORIGINS[0],
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info',
  'Vary': 'Origin',
});
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const DELIVERY: Record<string, string> = { link: 'link', email: 'email', them: 'card_to_them', me: 'card_to_giver' };

export async function hashIp(ip: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`belluh-gift:${ip}`));
  return Array.from(new Uint8Array(h).slice(0, 12), b => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  const headers = { ...cors(req.headers.get('origin')), 'Content-Type': 'application/json' }, json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  let b: any;
  try { b = await req.json(); } catch { return json({ error: 'Bad request' }, 400); }
  const on = await paymentsOn(db);

  if (b?.action === 'see') {
    if (!isCode(b.code)) return json({ error: 'No such gift' }, 404);
    const gift = await seeGift(db, b.code);
    return gift ? json({ gift }) : json({ error: 'No such gift' }, 404);
  }
  if (b?.action === 'open') {
    const { data: { user } } = await db.auth.getUser((req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, ''));
    if (!user) return json({ error: 'Not signed in' }, 401);
    if (!isCode(b.code)) return json({ state: 'unknown' });
    try {
      const ctx = await loadCtx(user.id, 'America/New_York');
      return json(await openGift(db, { user: user.id, partner: ctx.partnerId, code: b.code }));
    } catch (e) { console.error('gift open', String((e as Error)?.message ?? e).slice(0, 120)); return json({ error: 'Something went wrong' }, 502); }
  }

  const tz = typeof b?.timezone === 'string' ? b.timezone : null, sold = on && soldAt(countryOf(null, tz), tz);
  if (b?.action === 'sold') return json({ sold });
  if (!sold) return json({ error: 'failed', sold }, 409);
  const gift = {
    partner_one: text(b?.partnerOne, 60), partner_two: text(b?.partnerTwo, 60),
    recipient_email: text(b?.recipientEmail, 200).toLowerCase() || null,
    giver_name: text(b?.giverName, 60), giver_email: text(b?.giverEmail, 200).toLowerCase(),
    occasion: text(b?.occasion, 40), look: Number.isInteger(b?.look) && b.look >= 0 && b.look <= 20 ? b.look as number : 0, note: text(b?.note, 200),
    delivery: DELIVERY[b?.delivery as string] ?? '',
    mailing_address: text(b?.address, 240) || null,
    deliver_on: typeof b?.deliverOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.deliverOn) ? b.deliverOn as string : null,
    lang: checkoutLocale(b?.lang) === 'auto' ? null : text(b?.lang, 12) || null,
  };
  const mail = gift.delivery.startsWith('card_');
  const ok = gift.partner_one && gift.partner_two && gift.giver_name && gift.occasion && gift.note && gift.delivery
    && (!gift.recipient_email ? gift.delivery !== 'email' : isEmail(gift.recipient_email)) && isEmail(gift.giver_email)
    && (!mail || (gift.mailing_address?.length ?? 0) >= 8);
  if (!ok) return json({ error: 'Missing details' }, 400);
  if (!mail) gift.mailing_address = null;

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
  const ip_hash = await hashIp(ip);
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const { count } = await db.from('gift_orders').select('id', { count: 'exact', head: true }).eq('ip_hash', ip_hash).gte('created_at', since);
  if ((count ?? 0) >= 5) return json({ error: 'Too many gifts at once. Try again in a few minutes.' }, 429);

  // Where a card goes is for whoever mails it, and they read it on the payment at Stripe: it isn't kept here. An order
  // nobody paid for is forgotten after a month (some ways of paying take days).
  await db.from('gift_orders').delete().not('code', 'is', null).is('paid_at', null).lt('created_at', new Date(Date.now() - 30 * 86_400_000).toISOString());
  const code = newCode();
  const { data, error } = await db.from('gift_orders').insert({ ...gift, mailing_address: null, code, ip_hash }).select('id').single();
  if (error) { console.error('gift insert failed', error.message); return json({ error: 'Could not save the gift' }, 500); }
  try {
    await ensureProduct(GIFT);
    const s = await stripe('POST', 'checkout/sessions', giftFields({ ...gift, id: data.id, code }, { origin: homeOrigin(req.headers.get('origin')), tag: gift.lang, tax: Deno.env.get('STRIPE_TAX') === '1' }));
    if (typeof s?.url !== 'string' || !/^https?:\/\//.test(s.url)) throw new Error('no checkout url');
    const { error: kept } = await db.from('gift_orders').update({ session_id: s.id }).eq('id', data.id);
    if (kept) throw new Error(`gift ${kept.code}`);
    return json({ ok: true, id: data.id, url: s.url });
  } catch (e) {
    console.error('gift checkout', String((e as Error)?.message ?? e).slice(0, 120));
    return json({ error: 'failed' }, 502);
  }
});
