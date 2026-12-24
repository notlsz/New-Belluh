// End-to-end: a year of Duo as a gift, against the same local stand-in as api.e2e.test.mjs (see README.md). Bought by
// someone with no account, opened by either of the two it's for, once, and given back. It makes its own couples.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
process.env.PLAYWRIGHT ??= 'data:text/javascript,export const chromium={launch:async()=>({close(){}})}';   // people.mjs opens a browser; nothing here needs one
const { API, couple, must, people, service, sql } = await import('./people.mjs');

const ask = async (body, fn = 'belluh-gift', ip = crypto.randomUUID()) => { const r = await fetch(`${API}/functions/v1/${fn}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://127.0.0.1:4175', 'x-forwarded-for': ip }, body: JSON.stringify(body) }); return { http: r.status, ...(await r.json()) }; };
const GIFT = { partnerOne: 'Maya', partnerTwo: 'Dan', giverName: 'Sam', giverEmail: 'sam@example.com', occasion: 'Wedding', look: 2, note: 'For every chapter after the vows.', delivery: 'link', timezone: 'America/New_York', lang: 'en-US' };
const stripe = (path, body) => fetch(`http://127.0.0.1:3002/stripe/${path}`, { method: 'POST', body }).then(r => r.json());
const row = id => must(service.from('gift_orders').select('*').eq('id', id).single());
const open = (p, code) => p.call('open', { code }, 'belluh-gift'), duo = async p => (await p.call('status', {}, 'belluh-pay')).pay;
const refused = async (p, fn, body) => (await p.db.functions.invoke(fn, { body })).error?.context?.status;
const hook = event => { const body = JSON.stringify(event), t = Math.floor(Date.now() / 1000); return fetch(`${API}/functions/v1/stripe-webhook`, { method: 'POST', body, headers: { 'stripe-signature': `t=${t},v1=${crypto.createHmac('sha256', 'whsec_local').update(`${t}.${body}`).digest('hex')}` } }); };
const sentToStripe = () => JSON.parse(fs.readFileSync(process.env.GEMINI_LOG, 'utf8').trim().split('\n').filter(l => l.includes('checkout/sessions') && l.includes('"POST"')).at(-1)).stripe;
/** Given and paid for, the way a stranger on the landing page would */
async function bought(more = {}) {
  const g = await ask({ ...GIFT, ...more }); assert.equal(g.http, 200, JSON.stringify(g)); const cs = g.url.split('/').at(-1), { code } = await row(g.id);
  const { charge } = await stripe(`__pay/${cs}`); return { ...g, cs, code, charge };
}

test('A gift is paid for on the spot, and what the giver sees next is a link', async () => {
  const g = await ask(GIFT); assert.equal(g.http, 200); assert.match(g.url, /\/stripe\/pay\/cs_/);
  const { code, status, delivery, recipient_email } = await row(g.id), cs = g.url.split('/').at(-1), s = sentToStripe(); assert.match(code, /^[a-z2-9]{20}$/); assert.equal(status, 'requested'); assert.equal(delivery, 'link'); assert.equal(recipient_email, null);
  assert.equal(s.mode, 'payment'); assert.equal(s['line_items[0][price_data][unit_amount]'], '17999'); assert.equal(s['line_items[0][price_data][currency]'], 'usd'); assert.equal(s['line_items[0][price_data][product]'], 'belluh_gift');
  // The receipt goes to the giver with the link in it, so a closed tab loses nothing
  assert.equal(s['payment_intent_data[receipt_email]'], 'sam@example.com'); assert.ok(s['payment_intent_data[description]'].includes(`http://127.0.0.1:4175/gift?g=${code}`)); assert.equal(s.success_url, `http://127.0.0.1:4175/gift?g=${code}&s={CHECKOUT_SESSION_ID}`);
  assert.ok(!('payment_intent_data[metadata][address]' in s));

  // Before it's paid the link says so, whoever asks and however
  assert.equal((await ask({ action: 'see', code })).gift.state, 'unpaid');
  const [maya] = await couple(['Maya', 'Dan']); assert.equal((await open(maya, code)).state, 'unpaid');
  await stripe(`__pay/${cs}`);
  // And when it is, the link knows at once, whoever opens it first: nobody waits for a webhook, or for the giver to come back
  const { gift } = await ask({ action: 'see', code }); assert.deepEqual(gift, { state: 'ready', from: 'Sam', one: 'Maya', two: 'Dan', note: GIFT.note, look: 2, mail: false });
  const paid = await row(g.id); assert.equal(paid.status, 'paid'); assert.equal(paid.amount, 17999); assert.equal(paid.currency, 'USD'); assert.equal(paid.session_id, cs);
});

test('Either of the two opens it, once, and both of them have the year', async () => {
  const { id } = await bought(); assert.equal((await hook({ type: 'checkout.session.completed', data: { object: { id: 'cs_test_nobody', mode: 'payment', metadata: { gift: id } } } })).status, 500, 'a made-up checkout is looked up, and isn’t there');
  const g = await bought(); assert.equal((await hook({ type: 'checkout.session.completed', data: { object: { id: g.cs, mode: 'payment', metadata: { gift: g.id } } } })).status, 200); assert.equal((await row(g.id)).status, 'paid', 'Stripe’s word is enough when the giver never came back');
  const [maya, dan] = await couple(['Maya', 'Dan']), [eve] = await people(['Eve']);
  assert.equal((await duo(maya)).duo, false);
  const got = await open(dan, g.code); assert.equal(got.state, 'open'); assert.equal(got.from, 'Sam'); const days = (Date.parse(got.until) - Date.now()) / 86_400_000; assert.ok(days > 364 && days < 366.1, String(days));
  for (const p of [maya, dan]) { const v = await duo(p); assert.equal(v.duo, true); assert.equal(v.gift, 'Sam'); assert.equal(v.ending, true); }
  assert.equal((await maya.call('dates', {}, 'paid-agent')).dates.pay.left, null, 'and nothing is counted down for them');
  assert.equal((await open(maya, g.code)).state, 'open', 'opening it again is no mistake'); assert.equal((await open(eve, g.code)).state, 'opened', 'but it’s nobody else’s'); assert.equal((await duo(eve)).duo, false);
  assert.equal((await ask({ action: 'see', code: g.code })).gift.state, 'opened');
  // Nothing at Stripe belongs to it: there's nothing to cancel, renew or see receipts for, and no second subscription
  for (const action of ['stop', 'portal']) assert.equal(await refused(dan, 'belluh-pay', { action }), 404, action); assert.deepEqual(await maya.call('checkout', { every: 'year' }, 'belluh-pay'), { already: true });
  // The year ends by itself
  sql(`update subscriptions set paid_until = now() - interval '1 hour' where id = 'gift_${g.id}'`); assert.equal((await duo(maya)).duo, false);
});

test('Two people opening the same gift at the same moment: one of them has it', async () => {
  const g = await bought(); await ask({ action: 'see', code: g.code });
  const all = await people(['Ann', 'Bea', 'Cal', 'Dee']), r = await Promise.all(all.map(p => open(p, g.code)));
  assert.equal(r.filter(x => x.state === 'open').length, 1, JSON.stringify(r)); assert.equal(r.filter(x => x.state === 'opened').length, 3);
});

test('Someone who already has Duo keeps the gift for later, and a refund takes it back', async () => {
  const [kai, noa] = await couple(['Kai', 'Noa']), g = await bought(); await ask({ action: 'see', code: g.code });
  sql(`insert into subscriptions (id, payer, customer, status, every, currency, amount, paid_until) values ('sub_kai${g.id.slice(0, 8)}', '${kai.id}', 'cus_kai', 'active', 'month', 'USD', 2999, now() + interval '20 days')`);
  assert.deepEqual(await open(noa, g.code), { state: 'later', from: 'Sam' }); assert.equal((await ask({ action: 'see', code: g.code })).gift.state, 'ready', 'still theirs to open');
  sql(`update subscriptions set status = 'canceled' where payer = '${kai.id}'`); assert.equal((await open(noa, g.code)).state, 'open'); assert.equal((await duo(kai)).gift, 'Sam');

  const event = { type: 'charge.refunded', data: { object: { id: g.charge, metadata: { gift: g.id }, refunded: true } } };
  assert.equal((await hook(event)).status, 200); assert.equal((await duo(kai)).duo, true, 'what Stripe says when asked, not what the event claims');
  await stripe(`__refund/${g.charge}`); assert.equal((await hook(event)).status, 200); assert.equal((await duo(kai)).duo, false); assert.equal((await ask({ action: 'see', code: g.code })).gift.state, 'gone');
  const closed = await bought(); await ask({ action: 'see', code: closed.code }); await stripe(`__refund/${closed.charge}`); await hook({ ...event, data: { object: { id: closed.charge, metadata: { gift: closed.id } } } }); assert.equal((await open(noa, closed.code)).state, 'gone');
});

test('A card in the mail tells whoever mails it where and by when; nothing is sold where it isn’t yet, or without the details', async () => {
  const g = await ask({ ...GIFT, delivery: 'them', address: '12 Rose Lane, Portland, OR 97201', deliverOn: '2027-01-14', lang: 'ja-JP' }); assert.equal(g.http, 200); const s = sentToStripe(), { code } = await row(g.id);
  assert.equal(s['payment_intent_data[metadata][address]'], '12 Rose Lane, Portland, OR 97201'); assert.equal(s['payment_intent_data[metadata][mail_to]'], 'them'); assert.equal(s['payment_intent_data[metadata][by]'], '2027-01-14'); assert.equal(s.locale, 'ja'); assert.ok(s.success_url.startsWith(`http://127.0.0.1:4175/ja/gift?g=${code}`));
  assert.equal((await row(g.id)).mailing_address, null, 'and we don’t keep it ourselves');
  // An order nobody paid for is forgotten after a month; one from before there was anything to pay with, never by itself
  sql(`update gift_orders set created_at = now() - interval '31 days' where id = '${g.id}'`); const old = sql("insert into gift_orders (partner_one, partner_two, recipient_email, giver_name, giver_email, occasion, note, delivery, created_at) values ('A', 'B', 'a@b.co', 'C', 'c@d.co', 'Wedding', 'x', 'email', now() - interval '90 days') returning id");
  assert.equal((await ask(GIFT)).http, 200); assert.equal(sql(`select count(*) from gift_orders where id = '${g.id}'`), '0'); assert.equal(sql(`select count(*) from gift_orders where id = '${old}'`), '1'); sql(`delete from gift_orders where id = '${old}'`);
  const before = Number(sql('select count(*) from gift_orders'));
  for (const timezone of ['Europe/Berlin', 'Europe/Zagreb', 'Asia/Nicosia']) { assert.deepEqual(await ask({ ...GIFT, timezone }), { http: 409, error: 'failed', sold: false }, timezone); assert.equal((await ask({ action: 'sold', timezone })).sold, false); }
  for (const timezone of ['America/New_York', 'Europe/London', 'Asia/Tokyo', undefined]) assert.equal((await ask({ action: 'sold', timezone })).sold, true, timezone);
  for (const bad of [{ giverEmail: 'sam' }, { partnerTwo: ' ' }, { delivery: 'pigeon' }, { delivery: 'me', address: 'here' }, { delivery: 'email' }]) assert.equal((await ask({ ...GIFT, ...bad })).http, 400, JSON.stringify(bad));
  // Payments off: there's nothing to give yet, and it says so instead of taking an order nobody would answer
  assert.deepEqual(await ask(GIFT, 'free-gift'), { http: 409, error: 'failed', sold: false }); assert.equal((await ask({ action: 'sold' }, 'free-gift')).sold, false);
  assert.equal(Number(sql('select count(*) from gift_orders')), before, 'and none of that is written down');
  for (const code of ['', 'nope', '../../etc', 'a'.repeat(20)]) assert.equal((await ask({ action: 'see', code })).http, 404); assert.equal((await ask({ action: 'open', code })).http, 401);
  const ip = crypto.randomUUID(); for (let i = 0; i < 5; i++) assert.equal((await ask(GIFT, 'belluh-gift', ip)).http, 200); assert.equal((await ask(GIFT, 'belluh-gift', ip)).http, 429);
});

test('Deleting the account a gift was opened with asks nothing of Stripe, and the gift stays used', async () => {
  const g = await bought(); await ask({ action: 'see', code: g.code }); const [lu] = await people(['Lu']); assert.equal((await open(lu, g.code)).state, 'open');
  await stripe('__down', new URLSearchParams({ down: '1' })); const said = await refused(lu, 'delete-account', { confirm: true }); await stripe('__down', new URLSearchParams({ down: '0' })); assert.notEqual(said, 503, 'Stripe being out of reach doesn’t matter to it');
  sql(`delete from auth.users where id = '${lu.id}'`);
  assert.equal((await row(g.id)).opened_by, null); const [mo] = await people(['Mo']); assert.equal((await open(mo, g.code)).state, 'opened');
});
