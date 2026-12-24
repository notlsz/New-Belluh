// A year of Duo as a gift: the link, what the checkout is told, and when it's anyone's (supabase/functions/_shared/gifts.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { giftFields, giftLink, giftOf, isCode, newCode, sitePath, stateOf, yearFrom } from '../supabase/functions/_shared/gifts.ts';
import { covers, fields } from '../supabase/functions/_shared/pay.ts';
import { LOCALES, localeTag } from '../src/i18n/locale.ts';

test('A gift’s link is a secret nobody can guess, and opens the site in the giver’s language', () => {
  const codes = Array.from({ length: 400 }, newCode); assert.equal(new Set(codes).size, 400); for (const c of codes) assert.ok(isCode(c) && !/[ilo01]/.test(c), c);
  const seen = new Set(codes.join('')); assert.equal(seen.size, 31, 'every letter is used');
  for (const no of [null, 7, '', 'abc', 'A'.repeat(20), `${'a'.repeat(19)}'`, 'a'.repeat(21)]) assert.ok(!isCode(no), String(no));
  // The server's addresses are the site's own
  for (const l of LOCALES) assert.equal(sitePath(localeTag(l.lang, l.country)), l.prefix, l.prefix);
  assert.equal(giftLink('https://belluh.com', 'es-US', codes[0]), `https://belluh.com/es-mx/gift?g=${codes[0]}`);
});

test('The checkout is told a price, that it’s once, and to send the giver a receipt with the link in it', () => {
  const g = { id: 'g1', code: 'a'.repeat(20), partner_one: 'Maya', partner_two: 'Dan', giver_name: 'Sam', giver_email: 'sam@x.com', note: 'With love.', delivery: 'link', mailing_address: null, deliver_on: null };
  const f = Object.fromEntries(fields(giftFields(g, { origin: 'https://belluh.com', tag: 'en-US' })));
  assert.equal(f.mode, 'payment'); assert.equal(f['line_items[0][price_data][unit_amount]'], '17999'); assert.ok(!Object.keys(f).some(k => k.includes('recurring') || k.includes('subscription')));
  assert.equal(f['payment_intent_data[description]'], `A year of Belluh for Maya & Dan. Their link: https://belluh.com/gift?g=${g.code}`); assert.equal(f['payment_intent_data[receipt_email]'], 'sam@x.com'); assert.equal(f.success_url, `https://belluh.com/gift?g=${g.code}&s={CHECKOUT_SESSION_ID}`);
  assert.ok(!Object.keys(f).some(k => /address|mail_to|automatic_tax/.test(k)));
  const m = Object.fromEntries(fields(giftFields({ ...g, delivery: 'card_to_giver', mailing_address: '1 Main St', deliver_on: '2027-02-14' }, { origin: 'https://belluh.com', tag: 'ja-JP', tax: true })));
  assert.equal(m['payment_intent_data[metadata][address]'], '1 Main St'); assert.equal(m['payment_intent_data[metadata][by]'], '2027-02-14'); assert.equal(m['automatic_tax[enabled]'], 'true'); assert.equal(m.cancel_url, 'https://belluh.com/ja/give');
});

test('An event is about a gift only when it says so, and a year ends on the same day', () => {
  const e = (type: string, object: object) => giftOf({ type, data: { object } }), meta = { gift: 'g1' };
  assert.deepEqual(e('checkout.session.completed', { id: 'cs_test_1', mode: 'payment', metadata: meta }), { session: 'cs_test_1' }); assert.deepEqual(e('charge.refunded', { id: 'ch_1', metadata: meta }), { charge: 'ch_1' });
  assert.equal(e('checkout.session.completed', { id: 'cs_test_1', mode: 'subscription', metadata: { user: 'u' } }), null); assert.equal(e('charge.refunded', { id: 'ch_1', metadata: {} }), null); assert.equal(e('checkout.session.completed', { id: '../x', mode: 'payment', metadata: meta }), null); assert.equal(giftOf(null), null);
  const y = (s: string) => yearFrom(new Date(s)).toISOString().slice(0, 10); assert.equal(y('2026-12-24T10:00:00Z'), '2027-12-24'); assert.equal(y('2028-02-29T10:00:00Z'), '2029-02-28'); assert.equal(y('2027-02-28T10:00:00Z'), '2028-02-28');
});

test('Paid, opened and given back, in that order of weight; and an opened one covers them to its last day', () => {
  const at = '2026-12-24T10:00:00Z', s = (paid_at: string | null, opened_at: string | null, refunded_at: string | null) => stateOf({ paid_at, opened_at, refunded_at });
  assert.deepEqual([s(null, null, null), s(at, null, null), s(at, at, null), s(at, at, at), s(at, null, at)], ['unpaid', 'ready', 'opened', 'gone', 'gone']);
  const sub = { id: 'gift_g1', status: 'active', every: 'year' as const, paid_until: '2027-12-24T10:00:00Z' };
  assert.ok(covers(sub, new Date('2027-12-24T09:59:00Z'))); assert.ok(!covers(sub, new Date('2027-12-24T10:00:01Z')), 'nothing renews it'); assert.ok(!covers({ ...sub, status: 'canceled' }, new Date(at))); assert.ok(covers({ ...sub, id: 'sub_1' }, new Date('2028-06-01T00:00:00Z')), 'a subscription is Stripe’s to end');
});
