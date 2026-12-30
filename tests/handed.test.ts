// Keys that are handed over on belluh.com/numbers (docs/payments.md, "Switch it on"): node --experimental-strip-types --test tests/handed.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shut, unshut } from '../supabase/functions/_shared/handed.ts';
import { decide, EVENTS, hookUrl } from '../supabase/functions/_shared/stripehook.ts';
import { homeOrigin, SOLD } from '../supabase/functions/_shared/pay.ts';
import * as deploy from '../scripts/stripe-webhook.mjs';

const ME = 'the server’s own key, long enough', it = { key: 'sk_live_abcdefgh12345678', hook: 'whsec_1', hookId: 'we_1' };
test('What’s kept opens only with the server’s own key, under its own name', async () => {
  const a = await shut(it, 'stripe', ME), b = await shut(it, 'stripe', ME); assert.notEqual(a, b); assert.ok(!a.includes('sk_live')); assert.ok(a.length >= 40 && a.length <= 4000); assert.deepEqual(await unshut(a, 'stripe', ME), it);
  assert.equal(await unshut(a, 'stripe_test', ME), null, 'one can’t be put in the place of another'); assert.equal(await unshut(a, 'stripe', `${ME}!`), null); assert.equal(await unshut(`${a.slice(0, -6)}AAAAA=`, 'stripe', ME), null);
  for (const x of [null, undefined, '', '1', '1.a.b', '2.' + a.slice(2), 'nonsense']) assert.equal(await unshut(x, 'stripe', ME), null); await assert.rejects(shut(it, 'stripe', 'short'));
});
test('Stripe is told once where to send its events, and the same as the deploy tells it', () => {
  const url = hookUrl('https://x.supabase.co/'), at = (id: string, more = {}) => ({ id, url, status: 'enabled', enabled_events: EVENTS, ...more }); assert.equal(url, 'https://x.supabase.co/functions/v1/stripe-webhook'); assert.deepEqual(EVENTS, deploy.EVENTS);
  assert.deepEqual(decide([], url, null), { make: true, off: [] }); assert.deepEqual(decide([at('we_1')], url, 'we_1'), { make: false, off: [] }); assert.deepEqual(decide([at('we_1'), at('we_2')], url, 'we_2'), { make: false, off: ['we_1'] });
  // One we don't hold the secret of is no use, one that was made when there was less to hear isn't either, and nobody else's is touched
  assert.deepEqual(decide([at('we_1')], url, null), { make: true, off: ['we_1'] }); assert.deepEqual(decide([at('we_1', { enabled_events: ['invoice.paid'] })], url, 'we_1'), { make: true, off: ['we_1'] }); assert.deepEqual(decide([at('we_1', { enabled_events: ['*'] })], url, 'we_1'), { make: false, off: [] });
  assert.deepEqual(decide([at('we_1', { url: 'https://someone.else/hook' }), at('we_3', { status: 'disabled' })], url, null), { make: true, off: [] });
});
test('A key goes to the server and never comes back, and nothing but the server may read the table', () => {
  const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'), fn = read('supabase/functions/belluh-keys/index.ts'), sql = read('supabase/migrations/20270103020000_handed.sql'), page = read('src/components/Money.tsx');
  assert.match(sql, /enable row level security/); assert.match(sql, /revoke all on public\.server_keys from public, anon, authenticated/); assert.doesNotMatch(sql, /create policy/); assert.match(read('.github/workflows/supabase-deploy.yml'), /functions deploy belluh-keys .*--no-verify-jwt/);
  const answers = fn.slice(fn.indexOf('async function stands'), fn.indexOf('async function hand')); assert.doesNotMatch(answers, /shut:|\.hook\b|heldKey|unshut/); assert.doesNotMatch(fn, /console\.\w+\([^)]*[ (,]key\b/); assert.match(page, /type="password"/); assert.match(page, /setKey\(''\)/); assert.doesNotMatch(page, /localStorage|sessionStorage|console\./);
  assert.equal(SOLD.length, 3); for (const o of ['https://belluh.com', 'https://belluh.placetta.pages.dev', 'https://belluh-now.pages.dev']) assert.equal(homeOrigin(o), o); for (const o of ['https://belluh-now.pages.dev.evil.com', 'https://xbelluh-now.pages.dev', 'https://evil.com', null]) assert.equal(homeOrigin(o), 'https://belluh.com');
});
