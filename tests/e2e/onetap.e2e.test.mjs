// End-to-end: somebody who came in with one tap (docs/one-tap.md), on the same local stand-in as api.e2e.test.mjs (README.md). They read
// and write their own like anyone; this is what differs. Needs psql.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';

const URL_ = 'http://127.0.0.1:3000', SECRET = 'belluh-local-test-secret-0123456789abcdef';
const jwt = claims => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'), h = b({ alg: 'HS256', typ: 'JWT' }), p = b({ aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600, ...claims }); return `${h}.${p}.${crypto.createHmac('sha256', SECRET).update(`${h}.${p}`).digest('base64url')}`; };
const client = token => createClient(URL_, jwt({ role: 'anon' }), { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${token}` } } }), service = client(jwt({ role: 'service_role' }));
const sql = q => execFileSync('psql', ['-q', '-t', '-A', '-d', process.env.PGDATABASE ?? 'belluh', '-c', q]).toString().trim();
const must = async q => { const { data, error } = await q; assert.equal(error, null, error?.message); return data; };

/** Comes in the way the app does it, through the sign-in itself */
async function tap(name, more = {}) {
  const c = createClient(URL_, jwt({ role: 'anon' }), { auth: { persistSession: false, autoRefreshToken: false } }), { data, error } = await c.auth.signInAnonymously(name ? { options: { data: { full_name: name, ...more } } } : undefined);
  assert.equal(error, null); assert.equal(data.user.is_anonymous, true);
  if (name) await must(c.from('profiles').upsert({ id: data.user.id, full_name: name }, { onConflict: 'id' }));
  return { id: data.user.id, db: c, call: async (body, fn = 'belluh-agent') => { const r = await c.functions.invoke(fn, { body: { timezone: 'America/Los_Angeles', ...body } }); return r.data ?? { status: r.error?.context?.status, ...(await r.error?.context?.json?.().catch(() => ({}))) }; } };
}
/** An account with an email, the way they were all made before */
async function signedUp(name, partner = null) {
  const id = crypto.randomUUID(), email = `${name.toLowerCase()}-${id.slice(0, 6)}@test.com`; sql(`insert into auth.users (id, email) values ('${id}', '${email}')`);
  await must(service.from('profiles').upsert({ id, full_name: name, partner_name: partner })); return { id, email, db: client(jwt({ role: 'authenticated', sub: id, email })) };
}

test('someone who joins with a tap is called what their partner calls them, until they say otherwise', async () => {
  const anna = await tap('Anna'); await must(anna.db.from('profiles').update({ partner_name: 'Tommy' }).eq('id', anna.id));
  const tom = await tap(), token = await must(anna.db.rpc('create_partner_invite')); assert.equal(await must(tom.db.rpc('accept_partner_invite', { p_token: token })), anna.id);
  assert.equal((await must(tom.db.from('profiles').select('full_name').eq('id', tom.id)))[0].full_name, 'Tommy');
  assert.deepEqual((await must(anna.db.from('profiles').select('full_name').order('full_name'))).map(p => p.full_name), ['Anna', 'Tommy'], 'they see each other');
  const eve = await tap(); assert.ok((await eve.db.rpc('accept_partner_invite', { p_token: token })).error, 'one link, one person');
  assert.equal((await must(eve.db.from('journal_entries').select('id'))).length, 0);
  // Somebody who has a name keeps it, whatever they're called elsewhere
  const zoe = await signedUp('Zoe', 'Bear'), leo = await signedUp('Leo'), mia = await tap('Mia');
  await must(leo.db.rpc('accept_partner_invite', { p_token: await must(zoe.db.rpc('create_partner_invite')) })); assert.equal((await must(service.from('profiles').select('full_name').eq('id', leo.id)))[0].full_name, 'Leo');
  await must(mia.db.rpc('accept_partner_invite', { p_token: await must((await signedUp('Ben', 'Bug')).db.rpc('create_partner_invite')) })); assert.equal((await must(service.from('profiles').select('full_name').eq('id', mia.id)))[0].full_name, 'Mia');
});

test('whoever joins has a name for the other one and for Bella, however they came in', async () => {
  const join = async (inviter, meta) => { const id = crypto.randomUUID(), email = `new-${id.slice(0, 6)}@test.com`; sql(`insert into auth.users (id, email, raw_user_meta_data) values ('${id}', '${email}', '${JSON.stringify(meta)}')`); const db = client(jwt({ role: 'authenticated', sub: id, email })); await must(db.rpc('accept_partner_invite', { p_token: await must(inviter.db.rpc('create_partner_invite')) })); return (await must(db.from('profiles').select('full_name').eq('id', id)))[0].full_name; };
  assert.equal(await join(await signedUp('Zoe', 'Bear'), { full_name: 'Leo Park' }), 'Leo Park', 'Google said it, and made no profile');
  assert.equal(await join(await signedUp('Ann', 'Bear'), {}), 'Bear', 'nobody said it, so what they’re called here');
  assert.equal(await join(await signedUp('Kay'), {}), null, 'nothing to go by is not a reason to keep them out');
  // What was typed on the first cards reaches Bella
  const anna = await tap('Anna'); await must(anna.db.from('profiles').upsert({ id: anna.id, partner_name: 'Tom', full_name: 'Anna' }, { onConflict: 'id' })); assert.equal((await anna.call({ action: 'history' })).partner_name, 'Tom');
});

test('nobody makes themselves the owner, or a paying customer', async () => {
  const anna = await tap('Anna'), eve = createClient(URL_, jwt({ role: 'anon' }), { auth: { persistSession: false, autoRefreshToken: false } }), { data } = await eve.auth.signInAnonymously();
  for (const x of [{ is_admin: true }, { is_premium: true }, { subscription_status: 'active' }, { stripe_customer_id: 'cus_1' }, { trial_ends_at: '2099-01-01' }, { tenant_id: anna.id }]) {
    assert.ok((await anna.db.from('profiles').update(x).eq('id', anna.id)).error, `${Object.keys(x)} on their own row`); assert.ok((await eve.from('profiles').insert({ id: data.user.id, ...x })).error, `${Object.keys(x)} on a new one`);
  }
  assert.equal(sql(`select count(*) from profiles where is_admin or is_premium or subscription_status is not null`), '0');
  await must(anna.db.from('profiles').update({ full_name: 'Anna B', avatar_url: 'x', partner_name: 'Tom' }).eq('id', anna.id)); assert.equal(sql(`select full_name from profiles where id = '${anna.id}'`), 'Anna B', 'what is theirs, they still write');
});

test('Bella answers them, for an evening’s talk an hour, and they can’t look up who has a Belluh', async () => {
  const anna = await tap('Anna'), said = await anna.call({ action: 'chat', message: 'how are we doing this week?' }); assert.ok(said.messages.at(-1).body.length > 0);
  const zoe = await signedUp('Zoe'), take = (id, n) => must(service.rpc('ai_take_call', { p_user: id, p_limit: 40, p_kind: 'test', p_global_limit: 200 }));
  for (let i = 0; i < 30; i++) assert.equal(await take(anna.id), true, `call ${i + 1}`);
  assert.equal(await take(anna.id), false, 'thirty an hour, not forty'); for (let i = 0; i < 40; i++) assert.equal(await take(zoe.id), true);
  // Guests together never use up more than a quarter: there's room left for everybody else
  const crowd = await tap(); let got = 0; for (let i = 0; i < 25; i++) if (await take(crowd.id)) got++; assert.ok(got <= 19, `${got}`);
  assert.equal((await anna.db.rpc('find_user_by_email', { p_email: zoe.email })).data, null, 'not with a tap'); assert.equal((await (await signedUp('Kim')).db.rpc('find_user_by_email', { p_email: zoe.email })).data, zoe.id, 'someone we can write to may');
});

test('Bella is told the day and the hour where they are, not London’s', async () => {
  // One of these two is always on another date than the server
  const day = z => new Intl.DateTimeFormat('en-CA', { timeZone: z }).format(new Date()), tz = ['Pacific/Kiritimati', 'Pacific/Pago_Pago'].find(z => day(z) !== day('UTC'));
  const anna = await tap('Anna'); await must(anna.db.from('journal_entries').insert({ user_id: anna.id, content: 'Noodles on the fire escape', type: 'Freeform', is_shared: false, tags: ['circle:c1'], date: new Date().toISOString() }));
  await anna.call({ action: 'chat', message: 'what day is it?', timezone: tz });
  const told = fs.readFileSync(process.env.GEMINI_LOG, 'utf8').trim().split('\n').filter(l => l.includes('Noodles on the fire escape')).at(-1);
  assert.ok(told.includes(`- ${day(tz)} (today) Anna (you)`), 'her line is from today'); assert.match(told, new RegExp(`Right now.{1,4}It's \\d+:\\d\\d.[AP]M on .{10,40}, where they are \\(${tz}\\)\\. In a tool, today is ${day(tz)} and tomorrow is `));
});

test('what Bella says she did is done, and once however often it’s asked for', async () => {
  const anna = await tap('Anna'), set = () => sql(`select count(*) || ' ' || coalesce(max(body), '') from personal_reminders where user_id = '${anna.id}'`), say = () => anna.call({ action: 'chat', message: 'Hold me to it: flowers tomorrow at 6', timezone: 'America/New_York' });
  const first = await say(); assert.ok(first.messages.at(-1).body.length > 0); assert.ok(!/no tool|From Belluh/i.test(JSON.stringify(first)), 'nobody reads what she was told'); assert.equal(set(), '1 Buy flowers', 'her words alone set nothing: the tool did');
  await say(); assert.equal(set(), '1 Buy flowers', 'asked for twice, set once');
  const told = fs.readFileSync(process.env.GEMINI_LOG, 'utf8').trim().split('\n').filter(l => /flowers tomorrow at 6/i.test(l)).at(-1); assert.match(told, /still stand\)\\n- tomorrow at 6:00.PM: Buy flowers/, 'and she knows what she has set');
});

test('she keeps what they told her a moment ago when they say yes, once, in their words, and shares it only when that’s asked', async () => {
  const anna = await tap('Anna'), tom = await tap('Tom'); await must(tom.db.rpc('accept_partner_invite', { p_token: await must(anna.db.rpc('create_partner_invite')) }));
  const kept = () => sql(`select count(*) || ' ' || coalesce(string_agg(content || ' ' || is_shared, ', '), '') from journal_entries where user_id = '${anna.id}'`), say = message => anna.call({ action: 'chat', message });
  await say('we just watched Past Lives and cried'); assert.equal(kept(), '0', 'telling her isn’t asking');
  await say('Yes, keep it'); assert.equal(kept(), '1 We watched Past Lives and cried false'); await say('yes, keep it!'); assert.equal(kept(), '1 We watched Past Lives and cried false', 'once');
  await say('make something up'); assert.equal(kept(), '1 We watched Past Lives and cried false', 'never words they didn’t say');
  await say('oh and let Tom see it'); assert.equal(kept(), '1 We watched Past Lives and cried true'); assert.equal((await must(tom.db.from('journal_entries').select('content'))).length, 1);
});

test('nobody is rung up for them, and nobody pays for what one browser holds', async () => {
  const anna = await tap('Anna'), [b] = await must(service.from('bookings').insert({ user_id: anna.id, kind: 'table', title: 'Ramen', place: 'Ramen Taka', phone: '+14085550134', people: 2, starts_at: new Date(Date.now() + 3 * 864e5).toISOString(), status: 'prepared', call_status: 'ready' }).select('id'));
  const r = await anna.call({ action: 'booking_call', booking_id: b.id }); assert.equal(r.called, false); assert.match(r.message.body, /email or a Google account/); assert.equal(sql(`select call_status from bookings where id = '${b.id}'`), 'ready');
  const pay = await anna.call({ action: 'checkout', every: 'month' }, 'belluh-pay'); assert.equal(pay.status, 409); assert.equal(pay.error, 'keep');
  sql(`select test_keep('${anna.id}', 'anna-${anna.id.slice(0, 6)}@test.com')`); assert.equal(sql(`select public.is_guest('${anna.id}')`), 'f', 'an email makes it an account like any other');
});

test('someone who came in, left nothing and never came back is forgotten; a single line is enough to be kept', async () => {
  const [gone, wrote, back, asked, fresh] = await Promise.all([tap('Gone'), tap('Wrote'), tap('Back'), tap('Asked'), tap('Fresh')]), old = [gone, wrote, back, asked].map(x => `'${x.id}'`).join(', '), real = await signedUp('Real');
  sql(`update auth.users set created_at = now() - interval '40 days' where id in (${old}, '${real.id}'); update auth.sessions set updated_at = now() - interval '35 days' where user_id in ('${gone.id}', '${wrote.id}', '${asked.id}')`);
  await must(wrote.db.from('journal_entries').insert({ user_id: wrote.id, content: 'Noodles', type: 'Freeform', is_shared: false, tags: ['circle:c1'], date: new Date().toISOString() }));
  await must(service.from('agent_messages').insert({ user_id: asked.id, role: 'user', body: 'hi' }));
  const r = await fetch(`${URL_}/functions/v1/belluh-nudges?force=halves`, { method: 'POST', headers: { 'x-cron-secret': 'cron-test' } }).then(x => x.json()); assert.equal(r.guests_dropped, 1, JSON.stringify(r));
  const left = sql(`select string_agg(id::text, ',') from auth.users where id in (${old}, '${fresh.id}', '${real.id}')`); assert.ok(!left.includes(gone.id)); for (const x of [wrote, back, asked, fresh, real]) assert.ok(left.includes(x.id));
  assert.equal(sql(`select count(*) from profiles where id = '${gone.id}'`), '0');
  for (const fn of ['sweep_guests', 'is_guest', 'ai_take_call']) assert.ok((await fresh.db.rpc(fn, fn === 'is_guest' ? { p_user: fresh.id } : fn === 'ai_take_call' ? { p_user: fresh.id, p_limit: 1 } : {})).error, `${fn} is for the server`);
});

test('whoever tries it out gets “Now.” when they like, nobody else does, and a day later the two of them are gone (docs/try.md)', async () => {
  const day = new Date().toISOString().slice(0, 10), two = async more => { const a = await tap('Maya', more), b = await tap('Dan', more); await must(b.db.rpc('accept_partner_invite', { p_token: await must(a.db.rpc('create_partner_invite')) })); return [a, b]; };
  const [[maya, dan], [ana, leo], alone] = await Promise.all([two({ trying: true }), two({}), tap('Eve', { trying: true })]), now = (x, y) => x.db.rpc('try_now', { p_day: day, p_partner: y.id }).then(r => r.data), called = async (x, y) => (await must(x.db.rpc('kiss_day', { p_day: day, p_partner: y.id }))).call;
  assert.equal(await called(maya, dan), null); assert.equal(await now(maya, dan), true); for (const [x, y] of [[maya, dan], [dan, maya]]) assert.ok(Math.abs(await called(x, y) - Date.now()) < 20_000, 'on both of their phones'); assert.equal(await now(dan, maya), true, 'and again');
  assert.equal(await now(ana, leo), false, 'two who are really here wait for theirs'); assert.equal(await called(ana, leo), null); assert.equal(await now(alone, dan), false, 'and nobody calls somebody they aren’t with'); assert.ok((await maya.db.rpc('is_trying', { p_user: dan.id })).error, 'who’s trying is for the server');
  await must(maya.db.from('journal_entries').insert({ user_id: maya.id, content: 'Soup', type: 'Freeform', is_shared: true, tags: ['circle:c1'], date: new Date().toISOString() })); const ids = [maya, dan, ana, leo, alone].map(x => `'${x.id}'`).join(', '); sql(`update auth.users set created_at = now() - interval '26 hours' where id in (${ids}) and id <> '${alone.id}'`);
  await fetch(`${URL_}/functions/v1/belluh-nudges?force=halves`, { method: 'POST', headers: { 'x-cron-secret': 'cron-test' } }); const left = sql(`select string_agg(id::text, ',') from auth.users where id in (${ids})`); for (const x of [maya, dan]) assert.ok(!left.includes(x.id), 'also with something written'); for (const x of [ana, leo, alone]) assert.ok(left.includes(x.id)); assert.equal(sql(`select count(*) from journal_entries where user_id = '${maya.id}'`), '0');
});
