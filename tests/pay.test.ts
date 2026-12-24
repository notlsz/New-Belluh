// Duo (supabase/functions/_shared/pay.ts): what Stripe is told, what is kept of what it says, and who is covered.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fields, readSub, covers, signed, subOf, checkoutLocale, checkoutFields, homeOrigin, remindNow, soldAt, soldIn } from '../supabase/functions/_shared/pay.ts';
import { giftOf } from '../supabase/functions/_shared/gifts.ts';
import { duoIn, money } from '../supabase/functions/_shared/prices.ts';

const ME = '11111111-1111-4111-8111-111111111111', NOW = new Date('2026-12-24T12:00:00Z'), sec = (d: number) => Math.floor(NOW.getTime() / 1000) + d * 86400;
const sub = (o: object = {}) => ({ id: 'sub_1Abc', customer: 'cus_1', status: 'active', cancel_at_period_end: false, currency: 'usd', metadata: { user: ME }, items: { data: [{ current_period_end: sec(30), price: { unit_amount: 2999, currency: 'usd', recurring: { interval: 'month' } } }] }, ...o });

test('Stripe’s form fields are written its way', () => {
  assert.deepEqual(fields({ mode: 'subscription', line_items: [{ quantity: 1, price_data: { recurring: { interval: 'year' } } }], none: null, off: false }),
    [['mode', 'subscription'], ['line_items[0][quantity]', '1'], ['line_items[0][price_data][recurring][interval]', 'year'], ['off', 'false']]);
});

test('The checkout asks for exactly the price that is shown, in their money, for one of them on behalf of both', () => {
  const o = { user: ME, email: 'maya@example.com', customer: null, tag: 'ja-JP', every: 'month' as const, origin: 'https://belluh.com' };
  const f = Object.fromEntries(fields(checkoutFields({ ...o, country: 'JP' })));
  assert.equal(f['line_items[0][price_data][currency]'], 'jpy'); assert.equal(f['line_items[0][price_data][unit_amount]'], '2900'); assert.equal(f['line_items[0][price_data][recurring][interval]'], 'month');
  assert.equal(f.client_reference_id, ME); assert.equal(f['subscription_data[metadata][user]'], ME); assert.equal(f.customer_email, 'maya@example.com'); assert.equal(f.locale, 'ja'); assert.equal(f['adaptive_pricing[enabled]'], 'false');
  assert.equal(f.success_url, 'https://belluh.com/?duo={CHECKOUT_SESSION_ID}');
  for (const c of ['US', 'GB', 'DE', 'KR', 'BR', 'CH', 'ZZ']) {
    const d = duoIn(c), y = Object.fromEntries(fields(checkoutFields({ ...o, country: c, every: 'year' })));
    const back = Number(y['line_items[0][price_data][unit_amount]']) / (['JPY', 'KRW'].includes(d.currency) ? 1 : 100);
    assert.equal(money(back, d.currency), money(d.year, d.currency), c);
  }
  const again = Object.fromEntries(fields(checkoutFields({ ...o, country: 'US', customer: 'cus_9', tax: true })));
  assert.equal(again.customer, 'cus_9'); assert.equal(again.customer_email, undefined); assert.equal(again['automatic_tax[enabled]'], 'true');
});

test('A subscription is read from both the new and the old shape', () => {
  assert.deepEqual(readSub(sub()), { id: 'sub_1Abc', payer: ME, customer: 'cus_1', status: 'active', every: 'month', currency: 'USD', amount: 2999, paid_until: new Date(sec(30) * 1000).toISOString(), ending: false });
  assert.equal(readSub(sub({ items: { data: [{ price: { unit_amount: 1, currency: 'usd' } }] }, current_period_end: sec(5) }))!.paid_until, new Date(sec(5) * 1000).toISOString());
  assert.equal(readSub(sub({ cancel_at_period_end: true }))!.ending, true); assert.equal(readSub(sub({ cancel_at: sec(9) }))!.ending, true); assert.equal(readSub(sub({ metadata: { user: "x'; drop" } }))!.payer, null);
  for (const junk of [null, {}, { id: 'cus_1' }, { id: 'sub_../x' }]) assert.equal(readSub(junk), null);
});

test('Covered while it is paid, a week after a card fails, and not a day after it ends', () => {
  const s = (status: string, end: number, every: 'month' | 'year' = 'month') => ({ status, every, paid_until: new Date(sec(end) * 1000).toISOString() });
  assert.ok(covers(s('active', 3), NOW)); assert.ok(covers(s('trialing', 3), NOW));
  assert.ok(covers(s('past_due', 28), NOW), 'failed two days ago'); assert.ok(!covers(s('past_due', 18), NOW), 'failed twelve days ago'); assert.ok(covers(s('past_due', 362, 'year'), NOW)); assert.ok(!covers(s('past_due', 340, 'year'), NOW));
  for (const x of ['canceled', 'unpaid', 'incomplete', 'incomplete_expired', 'paused']) assert.ok(!covers(s(x, 20), NOW), x);
});

test('Only events Stripe signed, in the last five minutes, count', async () => {
  const body = '{"id":"evt_1"}', t = Math.floor(NOW.getTime() / 1000), sig = (secret: string, at = t, b = body) => `t=${at},v1=${createHmac('sha256', secret).update(`${at}.${b}`).digest('hex')},v0=zzz`;
  assert.ok(await signed(body, sig('whsec_a'), 'whsec_a', NOW.getTime()));
  assert.ok(!(await signed(body, sig('whsec_b'), 'whsec_a', NOW.getTime()))); assert.ok(!(await signed(body + ' ', sig('whsec_a'), 'whsec_a', NOW.getTime()))); assert.ok(!(await signed(body, sig('whsec_a', t - 600), 'whsec_a', NOW.getTime())));
  for (const h of [null, '', 't=1', 'v1=abc', 't=x,v1=y']) assert.ok(!(await signed(body, h, 'whsec_a', NOW.getTime())), String(h));
});

test('Every kind of event points at its subscription, and a strange one at nothing', () => {
  assert.equal(subOf({ type: 'customer.subscription.deleted', data: { object: { id: 'sub_9' } } }), 'sub_9'); assert.equal(subOf({ type: 'checkout.session.completed', data: { object: { subscription: 'sub_9' } } }), 'sub_9');
  assert.equal(subOf({ type: 'invoice.payment_failed', data: { object: { parent: { subscription_details: { subscription: 'sub_9' } } } } }), 'sub_9'); assert.equal(subOf({ type: 'invoice.paid', data: { object: { subscription: { id: 'sub_9' } } } }), 'sub_9');
  for (const e of [null, {}, { type: 'charge.refunded', data: { object: { id: 'sub_9' } } }, { type: 'customer.subscription.updated', data: { object: { id: '../v1/customers' } } }]) assert.equal(subOf(e), null);
});

test('The checkout speaks their language, and only ever sends them back to Belluh', () => {
  assert.deepEqual(['ja-JP', 'es-MX', 'es-ES', 'pt-BR', 'pt-PT', 'en-GB', 'de-CH', 'fr-CA', 'xx', null].map(checkoutLocale), ['ja', 'es-419', 'es', 'pt-BR', 'pt', 'en-GB', 'de', 'fr-CA', 'auto', 'auto']);
  assert.equal(homeOrigin('https://belluh.placetta.pages.dev'), 'https://belluh.placetta.pages.dev'); assert.equal(homeOrigin('https://www.belluh.com/'), 'https://www.belluh.com');
  for (const o of ['https://belluh.com.evil.example', 'http://belluh.com', 'https://evil.example', 'http://localhost:4175', null]) assert.equal(homeOrigin(o), 'https://belluh.com', String(o));
});

test('Whoever pays is told before it renews: once, in time for a year, once a year for a month', () => {
  const at = (d: number) => new Date(NOW.getTime() + d * 86_400_000).toISOString(), s = (o: object) => remindNow({ status: 'active', ending: false, every: 'year', paid_until: at(20), created_at: at(-345), reminded_at: null, ...o }, NOW);
  assert.ok(s({})); for (const o of [{ paid_until: at(40) }, { paid_until: at(9) }, { ending: true }, { status: 'past_due' }, { reminded_at: at(-1) }, { paid_until: null }]) assert.ok(!s(o), JSON.stringify(o));
  assert.ok(s({ reminded_at: at(-365) }), 'and again the year after');
  assert.ok(s({ every: 'month', created_at: at(-341) })); assert.ok(!s({ every: 'month', created_at: at(-200) })); assert.ok(!s({ every: 'month', created_at: at(-700), reminded_at: at(-100) }));
});

test('Duo isn’t sold in the European Economic Area until its cancel page exists', () => {
  for (const c of ['DE', 'FR', 'IT', 'ES', 'PT', 'NO', 'IE']) assert.ok(!soldIn(c), c);
  for (const c of ['US', 'GB', 'JP', 'KR', 'CH', 'BR', 'MX', 'CN']) assert.ok(soldIn(c), c);
  // Belluh doesn't know Croatia by name, so it's taken for the US everywhere else. Not here.
  for (const tz of ['Europe/Zagreb', 'Europe/Sofia', 'Europe/Tallinn', 'Atlantic/Reykjavik', 'Europe/Luxembourg', 'Atlantic/Azores']) assert.ok(!soldAt('US', tz), tz);
  assert.ok(soldAt('US', 'America/New_York')); assert.ok(soldAt('US', null)); assert.ok(soldAt('GB', 'Europe/London')); assert.ok(!soldAt('DE', 'America/New_York'), 'someone who told Bella they live in Germany');
});

test('Deleting an account stops what it pays for before anything else is touched', () => {
  const src = fs.readFileSync(path.join(import.meta.dirname, '..', 'supabase/functions/delete-account/index.ts'), 'utf8');
  assert.ok(src.indexOf('await stopAll(') > 0 && src.indexOf('await stopAll(') < src.indexOf('await removeFiles(user.id)')); assert.match(src, /nothing was deleted/);
});

test('The deploy makes one webhook at Stripe, keeps it while we hold its secret, and replaces it when we don’t', async () => {
  const { register, sha, EVENTS } = await import('../scripts/stripe-webhook.mjs');
  const url = 'https://x.supabase.co/functions/v1/stripe-webhook', at: any[] = [{ id: 'we_other', url: 'https://shop.example/hook', status: 'enabled' }], calls: string[] = [];
  const go = async (u: string, o: any) => {
    const p = u.replace('https://api.stripe.com/v1/', ''), b = new URLSearchParams(o.body ?? ''); calls.push(`${o.method} ${p}`);
    if (o.method === 'GET') return Response.json({ data: at });
    const id = /^webhook_endpoints\/(\w+)$/.exec(p)?.[1];
    if (id) { at.find(e => e.id === id).status = b.get('disabled') === 'true' ? 'disabled' : 'enabled'; return Response.json({}); }
    const made = { id: `we_${at.length}`, url: b.get('url'), status: 'enabled', secret: `whsec_${at.length}` }; at.push({ ...made, secret: undefined });
    assert.deepEqual(b.getAll('enabled_events[]'), EVENTS); return Response.json(made);
  };
  const run = (keptId: string | null) => register({ key: 'sk_test_x', url, version: '2026-12-16.endive', keptId, fetch: go as any });
  const first = await run(null); assert.deepEqual(first, { id: 'we_1', secret: 'whsec_1' });
  assert.equal(await run(sha('we_1')), null, 'nothing to do the second time');
  const again = await run(sha('we_gone')); assert.equal(again!.id, 'we_2');
  assert.deepEqual(at.map(e => [e.id, e.status]), [['we_other', 'enabled'], ['we_1', 'disabled'], ['we_2', 'enabled']], 'the old one is off, nobody else’s is touched');
  // Everything it asks for is something the webhook knows how to read
  const object = (type: string) => (type.startsWith('customer.') ? { id: 'sub_1' } : type.startsWith('checkout.') ? { subscription: 'sub_1' } : type.startsWith('charge.') ? { id: 'ch_1', metadata: { gift: 'g1' } } : { parent: { subscription_details: { subscription: 'sub_1' } } });
  for (const type of EVENTS) { const e = { type, data: { object: object(type) } }; assert.ok(subOf(e) === 'sub_1' || giftOf(e), type); }
  // One made before there was so much to hear about is told to send the rest, and keeps its secret
  const old = [{ id: 'we_9', url, status: 'enabled', enabled_events: ['invoice.paid'] }], told: string[][] = [];
  const ask = async (u: string, o: any) => { if (o.method === 'GET') return Response.json({ data: old }); told.push([u.split('/v1/')[1], ...new URLSearchParams(o.body).getAll('enabled_events[]')]); return Response.json({}); };
  assert.equal(await register({ key: 'sk_test_x', url, version: '2026-12-16.endive', keptId: sha('we_9'), fetch: ask as any }), null); assert.deepEqual(told, [['webhook_endpoints/we_9', ...EVENTS]]);
});
