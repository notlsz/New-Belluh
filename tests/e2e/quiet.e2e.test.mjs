// End-to-end: Bella notices that two people have gone quiet, against the same local stand-in as api.e2e.test.mjs (see
// README.md). It makes its own couples, so it can run before or after the others. Needs psql for the accounts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';

const URL_ = 'http://127.0.0.1:3000', SECRET = 'belluh-local-test-secret-0123456789abcdef', DAY = 86_400_000;
const jwt = (role, sub = '', email = '') => {
  const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const h = b({ alg: 'HS256', typ: 'JWT' }), p = b({ role, ...(sub ? { sub, email } : {}), aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 });
  return `${h}.${p}.${crypto.createHmac('sha256', SECRET).update(`${h}.${p}`).digest('base64url')}`;
};
const client = (token) => createClient(URL_, jwt('anon'), { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
const service = client(jwt('service_role'));
const log = () => fs.readFileSync(process.env.GEMINI_LOG, 'utf8');
const at = (days, hours = 0) => new Date(Date.now() - days * DAY - hours * 3600_000).toISOString();
const must = async (q) => { const { data, error } = await q; assert.equal(error, null, error?.message); return data; };

/** Two people, connected for ten weeks, who shared something three days a week until `quietFrom` days ago */
async function couple(names, { quietFrom = 15, settings = [{}, {}] } = {}) {
  const ids = names.map(() => crypto.randomUUID());
  execFileSync('psql', ['-q', '-d', process.env.PGDATABASE ?? 'belluh', '-c', `insert into auth.users (id, email) values ${ids.map((id, i) => `('${id}', '${names[i].toLowerCase()}-${id.slice(0, 6)}@test.com')`).join(', ')}`]);
  await must(service.from('profiles').upsert(ids.map((id, i) => ({ id, email: `${id.slice(0, 6)}@test.com`, full_name: `${names[i]} Test` }))));
  await must(service.from('partner_connections').insert({ user_id: ids[0], partner_id: ids[1], status: 'connected', created_at: at(72) }));
  await must(service.from('agent_settings').upsert(ids.map((id, i) => ({ user_id: id, timezone: 'America/New_York', country: 'US', reminders_enabled: true, proactivity: 'normal', ...settings[i] }))));
  const entries = [];
  for (let d = 69; d >= quietFrom; d--) if ([0, 2, 5].includes(d % 7)) entries.push({ user_id: ids[d % 2], content: 'Noodles again', title: 'Us', type: 'text', is_shared: true, date: at(d), created_at: at(d) });
  await must(service.from('journal_entries').insert(entries));
  return { ids, me: client(jwt('authenticated', ids[0], 'a@test.com')), them: client(jwt('authenticated', ids[1], 'b@test.com')) };
}
const run = (user) => fetch(`${URL_}/functions/v1/belluh-nudges?force=daily&user=${user}`, { headers: { 'x-cron-secret': 'cron-test' } }).then(r => r.json());
const said = (id) => must(service.from('agent_messages').select('id, body, meta, created_at').eq('user_id', id).eq('meta->>why', 'quiet').order('created_at'));

test('Two quiet weeks: one of them hears it, once, with one small thing to do, and the other is simply asked out', async () => {
  const { ids: [a, b], me } = await couple(['Ana', 'Ben']);
  assert.equal((await run(a)).quiet, 1);
  const [m] = await said(a);
  assert.equal(m.body, "It's been a little quieter here than usual for you two, and that's all right. Shall I find a night for the noodle place you both keep writing about?");
  assert.equal(m.meta.kind, 'offer'); assert.equal(m.meta.status, 'open'); assert.match(m.meta.ask, /for Ben and me to do this week/);
  assert.equal((await run(a)).quiet, undefined, 'once');
  assert.equal((await run(b)).quiet, undefined, 'Ben is not told: Ana was asked');
  assert.equal((await said(b)).length, 0);

  // Saying yes runs it like any request of hers, and then nobody is asked again
  const { data: yes, error } = await me.functions.invoke('belluh-agent', { body: { action: 'offer_respond', message_id: m.id, accept: true } });
  assert.equal(error, null); assert.equal(yes.status, 'accepted'); assert.ok(yes.messages.length >= 2);
  await must(service.from('agent_messages').update({ created_at: at(5) }).eq('user_id', a));
  assert.equal((await run(b)).quiet, undefined, 'a plan is on its way'); assert.equal((await run(a)).quiet, undefined, 'not twice in a month');
});

test('Not now is taken at its word; the other is asked three days later, once', async () => {
  const { ids: [a, b], me } = await couple(['Cam', 'Dee']);
  await run(a);
  const [m] = await said(a);
  const { data } = await me.functions.invoke('belluh-agent', { body: { action: 'offer_respond', message_id: m.id, accept: false } });
  assert.equal(data.status, 'dismissed');
  assert.equal((await run(b)).quiet, undefined, 'not the same day');
  await must(service.from('agent_messages').update({ created_at: at(4) }).eq('id', m.id));
  assert.equal((await run(b)).quiet, 1);
  assert.equal((await run(a)).quiet, undefined); assert.equal((await said(a)).length, 1);
});

test('Whoever planned something last gets the night off', async () => {
  const { ids: [a, b] } = await couple(['Eli', 'Fay']);
  const t = at(30);
  await must(service.from('plans').insert({ created_by: a, partner_id: b, title: 'Bowling', timezone: 'America/New_York', status: 'confirmed', chosen_option: 'a', options: [{ id: 'a', starts_at: t, minutes: 90 }], created_at: at(33) }));
  assert.equal((await run(a)).quiet, undefined, 'Eli planned the last one');
  assert.equal((await run(b)).quiet, 1);
});

test('Silence for both when either has written about fear or a crisis, and nothing anywhere says so', async () => {
  const { ids: [a, b], them } = await couple(['Gil', 'Hana']);
  await must(service.from('journal_entries').insert({ user_id: b, content: 'I am scared of him when he drinks. He hit me again.', title: 'x', type: 'text', is_shared: false, date: at(40), created_at: at(40) }));
  const before = log().length;
  assert.equal((await run(a)).quiet, undefined); assert.equal((await run(b)).quiet, undefined);
  assert.equal((await said(a)).length + (await said(b)).length, 0);
  assert.ok(!log().slice(before).includes('scared of him'), 'her words went to no model');
  for (const id of [a, b]) assert.equal((await must(service.from('agent_activity').select('id').eq('user_id', id))).length, 0);
  assert.equal((await them.from('agent_messages').select('id')).data.length, 0);
});

test('Nothing is said when nothing is out of the ordinary, when something is already ahead, or when they asked for quiet', async () => {
  const fine = await couple(['Ian', 'Joy'], { quietFrom: 0 });
  assert.equal((await run(fine.ids[0])).quiet, undefined, 'still leaving each other things');
  const oneSlowWeek = await couple(['Kai', 'Lea'], { quietFrom: 8 });
  assert.equal((await run(oneSlowWeek.ids[0])).quiet, undefined, 'one slow week');
  const eager = await couple(['Max', 'Nia'], { quietFrom: 7, settings: [{ proactivity: 'more' }, {}] });
  assert.equal((await run(eager.ids[0])).quiet, 1, 'unless they asked to hear more');
  const planned = await couple(['Oz', 'Pia']);
  await must(service.from('plans').insert({ created_by: planned.ids[1], partner_id: planned.ids[0], title: 'Hike', timezone: 'America/New_York', options: [{ id: 'a', starts_at: new Date(Date.now() + 3 * DAY).toISOString(), minutes: 90 }] }));
  assert.equal((await run(planned.ids[0])).quiet, undefined, 'Pia already asked');
  const hushed = await couple(['Qi', 'Rae'], { settings: [{ proactivity: 'quiet' }, { reminders_enabled: false }] });
  assert.equal((await run(hushed.ids[0])).quiet, undefined); assert.equal((await run(hushed.ids[1])).quiet, undefined);
});

test('Thousands of messages in Us are still counted as days, private entries never are, and nobody else can ask', async () => {
  const { ids: [a, b], me } = await couple(['Uma', 'Val'], { quietFrom: 70 });
  const [x, y] = [a, b].sort();
  const rows = [];
  for (let d = 68; d >= 15; d--) if (d % 2 === 0) for (let i = 0; i < 120; i++) rows.push({ user_a: x, user_b: y, author: i % 2 ? a : b, role: 'user', body: 'hey', created_at: at(d, i / 60) });
  for (let i = 0; i < rows.length; i += 1000) await must(service.from('us_messages').insert(rows.slice(i, i + 1000)));
  await must(service.from('journal_entries').insert([1, 3, 5, 8, 10].map(d => ({ user_id: a, content: 'just for me', title: 'x', type: 'text', is_shared: false, date: at(d), created_at: at(d) }))));
  const days = await must(service.rpc('couple_days', { p_a: a, p_b: b, p_tz: 'Asia/Seoul' }));
  assert.ok(rows.length > 3000 && days.length < 120, `${rows.length} messages became ${days.length} days`);
  assert.ok(days.every(d => (Date.now() - Date.parse(d.day)) / DAY > 13), 'the private entries of the last two weeks are not in it');
  assert.equal((await run(a)).quiet, 1);
  for (const c of [me, client(jwt('anon'))]) assert.ok((await c.rpc('couple_days', { p_a: a, p_b: b })).error, 'only the server can call it');
});
