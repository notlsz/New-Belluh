// End-to-end: a Stripe key is handed over on belluh.com/numbers (belluh-keys, docs/payments.md), against the local stand-in (README.md) and a Stripe that knows whose key is whose. The
// functions called handed-* have no key in their environment, as on the live server until somebody hands one over.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
process.env.PLAYWRIGHT ??= 'data:text/javascript,export const chromium={launch:async()=>({close(){}})}';
const { API, sql, couple } = await import('./people.mjs');

const make = n => Array.from(crypto.randomBytes(n), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''), KEY = make(32), was = sql(`select prosrc from pg_proc where proname = 'numbers_key'`);
sql(`create or replace function public.numbers_key(p_key text) returns boolean language sql immutable set search_path = public as $$ select coalesce(p_key, '') ~ '^[a-z2-9]{32}$' and word_hash(p_key) = '${crypto.createHash('sha256').update(KEY).digest('hex')}' $$`);
sql('delete from server_keys');
// Whoever paid in the scenarios before this one doesn't any more: it's only off once nobody does
sql(`update subscriptions set status = 'canceled' where id like 'sub_%'`);
test.after(() => { sql(`create or replace function public.numbers_key(p_key text) returns boolean language sql immutable set search_path = public as $$${was}$$`); sql('delete from server_keys'); });
const post = async (fn, body, headers = {}) => { const r = await fetch(`${API}/functions/v1/${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }), t = await r.text(); let d = null; try { d = JSON.parse(t); } catch { /* words */ } return { http: r.status, text: t, ...d }; };
const keys = (action, more = {}, k = KEY) => post('belluh-keys', { k, action, ...more }), hand = key => keys('hand', { key }), stripe = path => fetch(`http://127.0.0.1:3002/stripe/${path}`, { method: 'POST' }).then(r => r.json());
const tell = (event, secret) => { const body = JSON.stringify(event), t = Math.floor(Date.now() / 1000); return post('handed-webhook', body, { 'stripe-signature': `t=${t},v1=${crypto.createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')}` }); }, hooks = async as => (await stripe('__hooks')).filter(h => h.as === as);

test('It opens with the page’s own key and nothing else, and says no more than where it stands', async () => {
  for (const k of ['', make(32), null, KEY.toUpperCase(), { a: 1 }]) assert.equal((await keys('look', {}, k)).http, 404); assert.equal((await post('belluh-keys', 'x')).http, 400);
  const s = await keys('look'); assert.deepEqual([s.on, s.by, s.paying, s.test, s.was], [false, null, 0, null, null]); assert.equal((await tell({}, 'whsec_x')).http, 503, 'nothing to sign with yet');
});
test('A test key asks nobody for money: it’s for walking through a checkout, and it says whether Stripe reached us', async () => {
  assert.equal((await keys('try')).no, 'none'); const s = await hand(' sk_test_handed0001 '); assert.equal(s.no, undefined); assert.equal(s.on, false); assert.equal(s.test.name, 'The books of mira01'); assert.ok(!s.text.includes('sk_test')); assert.ok(!sql('select shut from server_keys').includes('sk_test'));
  const [sam] = await couple(['Sam', 'Maya']); assert.equal((await sam.call('status', {}, 'handed-pay')).pay.on, false); assert.equal(await sam.call('checkout', { every: 'year' }, 'handed-pay'), null, 'turned down');
  const { url } = await keys('try'), cs = url.split('/').at(-1); assert.deepEqual([(await keys('tried', { session: cs })).paid], [false]); await stripe(`__pay/${cs}`); let t = await keys('tried', { session: cs }); assert.deepEqual([t.paid, t.heard], [true, false]);
  const h = (await hooks('acct_mira01')).filter(x => x.status === 'enabled').at(-1); assert.match(h.url, /\/functions\/v1\/stripe-webhook$/); assert.equal((await tell({ type: 'checkout.session.completed', data: { object: { id: cs } } }, 'whsec_wrong')).http, 400);
  assert.equal((await tell({ type: 'customer.subscription.updated', data: { object: { id: 'sub_1' } } }, h.secret)).http, 200); assert.equal(sql(`select count(*) from subscriptions where id = 'sub_1'`), '0'); sql(`update server_keys set heard_at = now() + interval '2 seconds'`); t = await keys('tried', { session: cs }); assert.deepEqual([t.paid, t.heard], [true, true]);
});
test('What isn’t a key, isn’t known, or can’t take money yet is told apart, and changes nothing', async () => {
  for (const [key, no] of [['pk_live_abcdefgh', 'publishable'], ['hello', 'shape'], ['', 'shape'], ['sk_live_nobody0001', 'unknown'], ['sk_live_unready01', 'charges']]) assert.equal((await hand(key)).no, no, key);
  await fetch('http://127.0.0.1:3002/stripe/__down', { method: 'POST', body: new URLSearchParams({ down: '1' }) }); assert.equal((await hand('sk_live_handed0001')).no, 'down'); await fetch('http://127.0.0.1:3002/stripe/__down', { method: 'POST', body: new URLSearchParams({ down: '0' }) }); assert.equal((await keys('look')).on, false);
});
test('The real key, and a minute later the two of them can pay: a checkout, back from it, and what Stripe says after', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya']), pay = (p, action, more) => p.call(action, more, 'handed-pay'); const s = await hand('sk_live_handed0001'); assert.deepEqual([s.no, s.on, s.by, s.name, s.account], [undefined, true, 'here', 'The books of mira01', 'mira01']); assert.ok(!s.text.includes('sk_live') && !s.text.includes('whsec'));
  assert.equal((await pay(sam, 'status')).pay.on, true); const { url } = await pay(sam, 'checkout', { every: 'year' }), cs = url.split('/').at(-1), { subscription } = await stripe(`__pay/${cs}`); const back = await pay(sam, 'done', { session: cs }); assert.equal(back.done, true); assert.equal((await pay(maya, 'status')).pay.duo, true);
  const h = (await hooks('acct_mira01')).filter(x => x.status === 'enabled').at(-1); await fetch(`http://127.0.0.1:3002/stripe/__set/${subscription}`, { method: 'POST', body: new URLSearchParams({ json: JSON.stringify({ status: 'past_due' }) }) });
  assert.equal((await tell({ type: 'customer.subscription.updated', data: { object: { id: subscription } } }, h.secret)).http, 200); assert.equal(sql(`select status from subscriptions where id = '${subscription}'`), 'past_due'); const now = await keys('look'); assert.equal(now.paying, 1); assert.ok(now.heard);
  // Off only once nobody would go on paying for what everybody has
  assert.equal((await keys('off')).no, 'paying'); sql(`update subscriptions set status = 'canceled' where id = '${subscription}'`);
});
test('Real money goes to one account: another one’s key is turned down, a new key of the same one isn’t, also after it was off', async () => {
  assert.equal((await hand('sk_live_stranger1')).no, 'account'); assert.equal((await keys('look')).account, 'mira01'); const n = (await hooks('acct_mira01')).length, s = await hand('sk_live_handed0002'); assert.deepEqual([s.no, s.on], [undefined, true]); assert.equal((await hooks('acct_mira01')).length, n, 'Stripe already knows where to write');
  const [zoe] = await couple(['Zoe', 'Kim']); assert.equal((await zoe.call('status', {}, 'handed-pay')).pay.on, true); const o = await keys('off'); assert.deepEqual([o.no, o.on, o.was], [undefined, false, 'The books of mira01']); assert.equal((await zoe.call('status', {}, 'handed-pay')).pay.on, false); assert.ok((await hooks('acct_mira01')).some(h => h.status === 'disabled'));
  assert.equal((await hand('sk_live_stranger1')).no, 'account'); assert.equal((await hand('sk_live_handed0001')).on, true); assert.equal((await keys('off')).on, false); assert.equal((await keys('off', { test: true })).test, null);
});
test('Nobody reads what’s kept but the server', async () => {
  const { jwt } = await import('./people.mjs'); for (const who of [jwt('anon'), jwt('authenticated', crypto.randomUUID())]) { const r = await fetch(`${API}/rest/v1/server_keys?select=*`, { headers: { apikey: jwt('anon'), authorization: `Bearer ${who}` } }); assert.ok([401, 403].includes(r.status) || (await r.json()).length === 0); assert.ok([401, 403].includes((await fetch(`${API}/rest/v1/server_keys`, { method: 'POST', headers: { apikey: jwt('anon'), authorization: `Bearer ${who}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'stripe' }) })).status)); }
});
