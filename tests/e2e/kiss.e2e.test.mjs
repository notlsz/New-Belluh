// End-to-end: the kiss (docs/kiss.md, supabase/migrations/20261229010000_kisses.sql and supabase/functions/_shared/kisscall.ts) as two people and a stranger,
// against the local stand-in (README.md). It hangs where both can see it, it pays for what's owed, and both phones hear "now" once a day, at once, or neither does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
process.env.PLAYWRIGHT ??= 'data:text/javascript,export const chromium={launch:async()=>({close(){}})}';
const { API, couple, people, service, sql } = await import('./people.mjs'); const { write } = await import('../../src/lib/kiss/kiss.ts'), { pack } = await import('../../src/lib/draw/ink.ts');

const LA = 'America/Los_Angeles', dayIn = (tz = LA, at = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at), TODAY = dayIn(), plus = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const line = (secs, x = {}) => write({ ms: secs * 1000, act: 'kiss', first: 0, wait: 800, let: 1, at: [[1, -2], [0, 3]], shake: [Array(Math.ceil(secs)).fill(1), Array(Math.ceil(secs)).fill(0)], ...x });
const keep = (p, partner, secs, x = {}) => p.db.rpc('kiss_keep', { p_id: x.id ?? crypto.randomUUID(), p_day: x.day ?? TODAY, p_tz: LA, p_at: x.at ?? Date.now(), p_line: x.line ?? line(secs), p_ms: Math.round(secs * 1000), p_act: x.act ?? 0, p_partner: partner?.id ?? null }), see = async (p, partner, day = TODAY) => { const { data, error } = await p.db.rpc('kiss_day', { p_day: day, p_partner: partner?.id ?? null }); assert.ifError(error); return data; };
const slip = (p, n = 1, x = {}) => sql(`insert into slips (owner, day, lang, word, mine, quote, at) select '${p.id}', '${TODAY}', '${x.lang ?? 'en'}', 'fine', true, 'I am fine', now() - interval '2 hours' + (g || ' minutes')::interval from generate_series(1, ${n}) g`);
const nudge = at => fetch(`${API}/functions/v1/belluh-nudges?force=kiss&at=${encodeURIComponent(at)}`, { method: 'POST', headers: { 'x-cron-secret': 'cron-test' } }).then(r => r.json());

test('It hangs where both of them see it, once however often it’s sent, and a stranger sees nothing', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya'], [], false, false), [eve] = await people(['Eve']); assert.deepEqual({ ...(await see(sam, maya)), now: 0 }, { now: 0, n: 0, best: null, today: [], call: null, apart: false, away: false, far: null, days: null, gaps: 0, owed: { me: 0, them: 0 } });
  const id = crypto.randomUUID(), first = await keep(sam, maya, 6.4, { id }); assert.ifError(first.error); assert.equal(first.data.n, 1); assert.equal(first.data.best, 6400); assert.equal(first.data.paid, 0); await keep(sam, maya, 6.4, { id });
  const hers = await see(maya, sam); assert.equal(hers.n, 1); assert.deepEqual([hers.today[0].id, hers.today[0].owner, hers.today[0].line], [id, sam.id, line(6.4)]); await keep(maya, sam, 2.2); assert.equal((await see(sam, maya)).today.length, 2); assert.equal((await see(sam, maya)).best, 6400);
  assert.equal((await see(eve, sam)).n, 0); assert.deepEqual((await eve.db.rpc('kisses_all', { p_partner: sam.id, p_before: null, p_n: 50 })).data, []); assert.equal((await eve.db.rpc('kiss_drop', { p_id: id })).data, false); assert.deepEqual((await eve.db.from('kisses').select('*')).data, []);
  assert.ok((await eve.db.from('kiss_calls').select('*')).error, 'when it’s going to be is nobody’s to read'); assert.ok((await sam.db.from('kisses').insert({ id: crypto.randomUUID(), owner: sam.id, day: TODAY, line: line(3), ms: 3000 })).error);
  const { data: own } = await sam.db.from('kisses').select('id'); assert.deepEqual(own.map(x => x.id), [id], 'his own are his to download'); assert.equal((await maya.db.rpc('kiss_drop', { p_id: id })).data, true, 'either of them takes one down'); assert.equal((await see(sam, maya)).n, 1);
});

test('What isn’t one isn’t kept', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya'], [], false, false);
  for (const [secs, x] of [[6, { line: '<b>' }], [.3, { line: line(6) }], [700, { line: line(6) }], [6, { act: 3 }], [6, { day: plus(TODAY, 2) }]]) assert.ok((await keep(sam, maya, secs, x)).error, JSON.stringify([secs, x])); assert.equal((await see(sam, maya)).n, 0);
  // One that waited for a connection keeps its own time; one from the future is from now
  const at = Date.now() - 3 * 86_400_000; await keep(sam, maya, 4, { at, day: plus(TODAY, -3) }); await keep(sam, maya, 5, { at: Date.now() + 9 * 86_400_000 }); const { data } = await sam.db.rpc('kisses_all', { p_partner: maya.id, p_before: null, p_n: 10 }); assert.equal(data.length, 2); assert.ok(Math.abs(data[1].at - at) < 5); assert.ok(data[0].at <= Date.now() + 5000);
});

test('It keeps which country it was in, which is how their song goes there, and nothing that isn’t one', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya'], [], false, false), put = async place => { const id = crypto.randomUUID(), r = await sam.db.rpc('kiss_keep', { p_id: id, p_day: TODAY, p_tz: LA, p_at: Date.now(), p_line: line(6), p_ms: 6000, p_act: 0, p_partner: maya.id, ...(place === undefined ? {} : { p_place: place }) }); assert.ifError(r.error); return id; };
  for (const [said, kept] of [['JP', 'JP'], ['jp', null], ['Japan', null], ["J'", null], ['', null], [null, null], [undefined, null]]) { const id = await put(said), hers = (await see(maya, sam)).today.find(k => k.id === id); assert.equal(hers.place, kept, `${said}`); }
  const { data } = await maya.db.rpc('kisses_all', { p_partner: sam.id, p_before: null, p_n: 50 }); assert.equal(data.length, 7); assert.equal(data.filter(k => k.place === 'JP').length, 1, 'and it comes along with all of them, so the song is the same on her phone');
});

test('Every second pays one back on both sides, the oldest first, and never more than there is', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya'], [], false, false); slip(sam, 4); slip(maya, 1); assert.deepEqual((await see(sam, maya)).owed, { me: 4, them: 1 }); assert.deepEqual((await see(maya, sam)).owed, { me: 1, them: 4 });
  const { data } = await keep(sam, maya, 3.2); assert.equal(data.paid, 4, 'three of his and the one of hers'); assert.deepEqual(data.owed, { me: 1, them: 0 }); assert.equal(data.today[0].paid, 4); assert.equal(sql(`select count(*) from slips where owner = '${sam.id}' and plea = 2`), '3'); assert.equal(sql(`select extract(minute from (select at from slips where owner = '${sam.id}' and coalesce(plea, 0) = 0) - (select min(at) from slips where owner = '${sam.id}'))::int`), '3', 'the last one is still open');
  assert.equal((await keep(maya, sam, .8)).data.paid, 1, 'a peck is worth one'); assert.equal((await keep(maya, sam, 9)).data.paid, 0);
});
test('A kiss from before doesn’t pay for what came after, and one alone pays for nothing', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya'], [], false, false); slip(sam, 2); assert.equal((await keep(sam, maya, 6, { at: Date.now() - 2 * 86_400_000, day: plus(TODAY, -2) })).data.paid, 0); assert.equal((await keep(sam, null, 6)).data.paid, 0); assert.equal((await see(sam, maya)).owed.me, 2);
});
test('Where a slip costs a coffee, a kiss doesn’t pay for it', async () => { const [a, b] = await couple(['Ayu', 'Budi'], [{ country: 'ID' }, { country: 'ID' }], false, false); slip(a, 2, { lang: 'id' }); assert.deepEqual((await see(a, b)).owed, { me: 0, them: 0 }); assert.equal((await keep(a, b, 5)).data.paid, 0); assert.equal(sql(`select count(*) from slips where owner = '${a.id}' and coalesce(plea, 0) = 0`), '2'); });

test('A jinx: whoever calls it first is owed one, only over something they agreed on, and only once', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya'], [], false, false), day = new Date().toISOString().slice(0, 10), play = (p, picks, o) => p.db.rpc('jinx_play', { p_day: day, p_picks: picks, p_partner: o.id }), callIt = (p, o) => p.db.rpc('jinx_call', { p_day: day, p_partner: o.id }).then(r => r.data);
  await play(sam, [0, 1, 0, 1, 0], maya); assert.deepEqual(await callIt(sam, maya), { by: null, won: false }, 'not before both have played'); await play(maya, [0, 0, 1, 1, 1], sam);
  const both = await Promise.all([callIt(sam, maya), callIt(maya, sam)]); assert.equal(both.filter(x => x.won).length, 1, 'two at once, and one of them was first'); const won = both[0].won ? [sam, maya] : [maya, sam]; assert.deepEqual(await callIt(won[1], won[0]), { by: 'them', won: false }); assert.deepEqual(await callIt(won[0], won[1]), { by: 'me', won: false });
  assert.equal((await won[1].db.rpc('jinx_day', { p_day: day, p_partner: won[0].id })).data.called, 'them'); assert.deepEqual((await see(won[1], won[0])).owed, { me: 1, them: 0 }); assert.equal((await keep(sam, maya, 2)).data.paid, 1); assert.deepEqual((await see(won[1], won[0])).owed, { me: 0, them: 0 });
  const [a, b] = await couple(['Ana', 'Leo'], [], false, false); await play(a, [0, 0, 0, 0, 0], b); await play(b, [1, 1, 1, 1, 1], a); assert.deepEqual(await callIt(a, b), { by: null, won: false }, 'they agreed on nothing');
});
test('A drawing bought for a kiss is paid like everything else', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya'], [], false, false); sql(`insert into drawings (user_id, day, ink, price, sold_at) values ('${maya.id}', '${TODAY}', '${pack({ rule: 'plain', lines: [{ ink: 0, pts: [[100, 100, 0], [400, 300, 90], [500, 420, 180]] }] })}', 0, now())`); assert.deepEqual((await see(sam, maya)).owed, { me: 1, them: 0 }); assert.equal((await keep(maya, sam, 1.4)).data.paid, 1); assert.deepEqual((await see(sam, maya)).owed, { me: 0, them: 0 });
});

/** The time their clocks say, on some day of the week from 1 to 7 that's still to come */
const when = (time, dow = null, from = 1) => { for (let i = from; ; i++) { if (plus(TODAY, i).endsWith('-12-31')) continue; /* that night has its own hour */ const d = plus(TODAY, i), t = new Date(sql(`select (timestamp '${d} ${time}' at time zone '${LA}')`)); if (dow === null || (new Date(`${d}T12:00:00Z`).getUTCDay() || 7) === dow) return { d, iso: t.toISOString() }; } }, calls = (x, y) => sql(`select coalesce(string_agg(day || ' ' || to_char(at at time zone '${LA}', 'HH24:MI') || ' ' || (told_at is not null) || ' ' || hush, ',' order by day), '') from kiss_calls where a = least('${x.id}'::uuid, '${y.id}') and b = greatest('${x.id}'::uuid, '${y.id}')`);
const due = async at => (await service.rpc('kiss_due', { p_now: at })).data ?? [], is = (rows, a, b) => rows.filter(r => [a.id, b.id].sort().join() === [r.a, r.b].sort().join()).length;

test('Once a day, when nobody knows, both at once: evenings in the week, and from half past ten on weekends', async () => {
  const pairs = []; for (let i = 0; i < 6; i++) pairs.push(await couple(['Sam', 'Maya'], [], false, false)); const wed = when('09:00', 3), sat = when('09:00', 6), new_ = pairs.flat().map(p => `'${p.id}'`).join(); sql(`update partner_connections set created_at = now() + interval '6 days' where user_id in (${new_})`); // still new by then
  await due(wed.iso); await due(sat.iso); for (const [a, b] of pairs) { const c = calls(a, b).split(',').map(x => x.split(' ')); assert.equal(c.length, 2); for (const [d, t, told] of c) { assert.equal(told, 'false', 'nobody has heard anything yet'); assert.ok(t >= (d === sat.d ? '10:30' : '17:30') && t <= '21:30', `${d} ${t}`); } }
  assert.ok(new Set(pairs.map(([a, b]) => calls(a, b))).size > 3, 'not the same for everybody'); assert.ok((await pairs[0][0].db.rpc('kiss_due', {})).error, 'nobody may ask when');
  const [a, b] = pairs[0], at = new Date(sql(`select at from kiss_calls where day = '${wed.d}' and a in ('${a.id}', '${b.id}')`)).getTime(); assert.equal(is(await due(new Date(at - 60_000).toISOString()), a, b), 0); assert.equal(is(await due(new Date(at + 60_000).toISOString()), a, b), 1); assert.equal(is(await due(new Date(at + 120_000).toISOString()), a, b), 0, 'and once');
  const seen = await see(a, b, wed.d); assert.ok(seen.call > 0); assert.equal((await see(b, a, wed.d)).call, seen.call, 'on both of them');
});
test('Nobody is told who asked for quiet, who has kissed already, or who said not tonight', async () => {
  const mon = when('08:30', 1), late = when('21:40', 1), go = async (names, settings, before = async () => {}) => { const [a, b] = await couple(names, settings, false, false); await before(a, b); await due(mon.iso); await due(late.iso); return [a, b, calls(a, b)]; };
  assert.equal((await go(['A', 'B'], [{ reminders_enabled: false }, {}]))[2], ''); assert.equal((await go(['C', 'D'], [{}, { proactivity: 'quiet' }]))[2], ''); assert.equal((await go(['E', 'F'], [{ reminders_enabled: false }, { timezone: 'Asia/Tokyo' }]))[2], '', 'nor from afar (far.e2e.test.mjs)');
  assert.equal((await go(['G', 'H'], [], async (a, b) => { sql(`update partner_connections set created_at = now() - interval '40 days' where user_id = '${a.id}'`); }))[2], '', 'and who doesn’t know what it is isn’t told to');
  const [k, l] = await couple(['K', 'L'], [], false, false); assert.equal((await k.db.rpc('kiss_hush', { p_day: TODAY, p_partner: l.id })).data, true); assert.equal((await see(l, k)).call, null, 'she isn’t told that he’d rather not'); assert.match(calls(k, l), /true$/); assert.equal((await k.db.rpc('kiss_hush', { p_day: plus(TODAY, 9), p_partner: l.id })).data, false);
  // They've kissed that day: there's nothing left to say
  const [m, n] = await couple(['M', 'N'], [], false, false); await due(mon.iso); sql(`insert into kisses (id, owner, day, at, line, ms) values (gen_random_uuid(), '${m.id}', '${mon.d}', (timestamp '${mon.d} 09:00' at time zone '${LA}'), '${line(3)}', 3000)`); sql(`update kiss_calls set at = (timestamp '${mon.d} 18:00' at time zone '${LA}') where a = least('${m.id}'::uuid, '${n.id}') and day = '${mon.d}'`); assert.equal(is(await due(when('18:01', 1).iso), m, n), 0);
});
test('Five evenings without an answer, and it’s once a week', async () => {
  const [a, b] = await couple(['Sam', 'Maya'], [], false, false), wed = when('09:00', 3, 1), low = [a.id, b.id].sort(); for (let i = 1; i <= 5; i++) sql(`insert into kiss_calls (a, b, day, at, told_at) values ('${low[0]}', '${low[1]}', '${plus(TODAY, -i)}', now() - interval '${i} days', now() - interval '${i} days')`);
  sql(`insert into kisses (id, owner, day, at, line, ms) values (gen_random_uuid(), '${a.id}', '${plus(TODAY, -9)}', now() - interval '9 days', '${line(3)}', 3000)`); // they know what it is
  await due(wed.iso); assert.equal(calls(a, b).split(',').length, 5); await due(when('09:00', 6, 1).iso); assert.equal(calls(a, b).split(',').length, 6, 'Saturday');
  sql(`insert into kisses (id, owner, day, at, line, ms) values (gen_random_uuid(), '${a.id}', '${plus(TODAY, -2)}', now() - interval '2 days', '${line(3)}', 3000)`); await due(when('09:00', 4, 1).iso); assert.equal(calls(a, b).split(',').length, 7, 'one answered, and it’s every day again');
});
test('On the evening of their date it’s an hour or two into it', async () => {
  const [a, b] = await couple(['Sam', 'Maya'], [], false, false), thu = when('09:00'); sql(`insert into date_nights (user_a, user_b, status, on_day, idea, starts_at) values ('${a.id}', '${b.id}', 'on', '${thu.d}', '{}', (timestamp '${thu.d} 19:00' at time zone '${LA}'))`); await due(thu.iso); const t = calls(a, b).split(' ')[1]; assert.ok(t >= '19:55' && t <= '21:10', t);
});
test('On December 31 it’s a few minutes before midnight, whatever else there was that day', async () => {
  const [a, b] = await couple(['Sam', 'Maya'], [], false, false), y = Number(TODAY.slice(0, 4)), d = `${y}-12-31`, at = t => new Date(sql(`select (timestamp '${d} ${t}' at time zone '${LA}')`)).toISOString(); sql(`update partner_connections set created_at = (timestamp '${d} 08:00' at time zone '${LA}') where user_id = '${a.id}'`);
  await due(at('09:00')); assert.match(calls(a, b), new RegExp(`${d} 23:54`)); sql(`insert into kisses (id, owner, day, at, line, ms) values (gen_random_uuid(), '${a.id}', '${d}', (timestamp '${d} 12:00' at time zone '${LA}'), '${line(3)}', 3000)`); assert.equal(is(await due(at('21:00')), a, b), 0); assert.equal(is(await due(at('23:55')), a, b), 1, 'though they’ve kissed at noon');
});
test('Both phones say it, in their own language, and neither says what it’s about', async () => {
  const LOG = process.env.GEMINI_LOG; if (!LOG) return; const ua = crypto.createECDH('prime256v1'); ua.generateKeys(); const auth = crypto.randomBytes(16), b64 = b => Buffer.from(b).toString('base64url'), h = (s, k, i, n) => Buffer.from(crypto.hkdfSync('sha256', k, s, i, n));
  const read = p => { const b = Buffer.from(p.push, 'base64'), salt = b.subarray(0, 16), n = b[20], pub = b.subarray(21, 21 + n), ct = b.subarray(21 + n), ikm = h(auth, ua.computeSecret(pub), Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), pub]), 32), d = crypto.createDecipheriv('aes-128-gcm', h(salt, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16), h(salt, ikm, Buffer.from('Content-Encoding: nonce\0'), 12)); d.setAuthTag(ct.subarray(ct.length - 16)); const s = Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]); return JSON.parse(s.subarray(0, s.length - 1).toString()); };
  const [sam, maya] = await couple(['Sam', 'Maya'], [{}, { lang: 'fr-FR' }], false, false), end = p => `http://127.0.0.1:3002/push/${p.id.slice(0, 8)}`; for (const p of [sam, maya]) await service.from('push_subscriptions').insert({ user_id: p.id, endpoint: end(p), p256dh: b64(ua.getPublicKey()), auth: b64(auth) });
  const got = p => fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean).map(x => JSON.parse(x)).filter(x => x.push !== undefined && end(p).endsWith(x.url)).map(read), put = () => sql(`insert into kiss_calls (a, b, day, at) values (least('${sam.id}'::uuid, '${maya.id}'), greatest('${sam.id}'::uuid, '${maya.id}'), '${TODAY}', now() - interval '1 minute')`); put();
  const r = await nudge(new Date().toISOString()); assert.ok(r.called >= 1, JSON.stringify(r).slice(0, 300)); const [his, hers] = [got(sam), got(maya)]; assert.deepEqual([his.length, hers.length], [1, 1]); assert.equal(his[0].title, 'Now.'); assert.match(his[0].body, /Maya/); assert.match(hers[0].body, /Sam/); assert.notEqual(his[0].title, hers[0].title, 'she reads French'); for (const x of [his[0], hers[0]]) { assert.equal(x.url, '/?tab=kiss'); assert.doesNotMatch(`${x.title} ${x.body}`, /kiss|baiser|embrass|bisou/i); }
  assert.ok((await see(sam, maya)).call > 0); assert.equal((await see(maya, sam)).call, (await see(sam, maya)).call); await nudge(new Date().toISOString()); assert.equal(got(sam).length, 1, 'once');
  // And how long the two of them took to get there is worked out from it
  const { data } = await keep(maya, sam, 6.4); assert.ok(data.today[0].late >= 0 && data.today[0].late < 60, String(data.today[0].late)); assert.equal((await keep(maya, sam, 2)).data.today[0].late, null, 'only the first one is late');
});
test('In Lagos a lock screen names nobody, whatever it’s for', async () => {
  const LOG = process.env.GEMINI_LOG; if (!LOG) return; const ua = crypto.createECDH('prime256v1'); ua.generateKeys(); const auth = crypto.randomBytes(16), b64 = b => Buffer.from(b).toString('base64url'), h = (s, k, i, n) => Buffer.from(crypto.hkdfSync('sha256', k, s, i, n));
  const read = p => { const b = Buffer.from(p.push, 'base64'), salt = b.subarray(0, 16), n = b[20], pub = b.subarray(21, 21 + n), ct = b.subarray(21 + n), ikm = h(auth, ua.computeSecret(pub), Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), pub]), 32), d = crypto.createDecipheriv('aes-128-gcm', h(salt, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16), h(salt, ikm, Buffer.from('Content-Encoding: nonce\0'), 12)); d.setAuthTag(ct.subarray(ct.length - 16)); const s = Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]); return JSON.parse(s.subarray(0, s.length - 1).toString()); };
  const TZ = 'Africa/Lagos', day = dayIn(TZ), [ada, obi] = await couple(['Ada', 'Obi'], [{ timezone: TZ, country: 'NG' }, { timezone: TZ, country: null }], false, false), end = `http://127.0.0.1:3002/push/${obi.id.slice(0, 8)}`; await service.from('push_subscriptions').insert({ user_id: obi.id, endpoint: end, p256dh: b64(ua.getPublicKey()), auth: b64(auth) });
  sql(`insert into kiss_calls (a, b, day, at) values (least('${ada.id}'::uuid, '${obi.id}'), greatest('${ada.id}'::uuid, '${obi.id}'), '${day}', now() - interval '1 minute')`); await nudge(new Date().toISOString()); await service.from('partner_notes').insert({ from_user: ada.id, to_user: obi.id, body: 'x' }).then(() => {});
  const got = () => fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean).map(x => JSON.parse(x)).filter(x => x.push !== undefined && end.endsWith(x.url)).map(read), all = got(); assert.equal(all.length, 1); assert.deepEqual([all[0].title, all[0].body, all[0].url], ['Now.', '', '/?tab=kiss']); assert.ok(!/Ada|Obi/.test(JSON.stringify(all)));
});
test('Where one of them has written something that sounds like fear, nothing goes out and nobody’s told that it didn’t', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya'], [], false, false); await service.from('journal_entries').insert({ user_id: maya.id, content: 'He hit me again and I am scared to go home', type: 'text', is_shared: false }); sql(`insert into kiss_calls (a, b, day, at) values (least('${sam.id}'::uuid, '${maya.id}'), greatest('${sam.id}'::uuid, '${maya.id}'), '${TODAY}', now() - interval '1 minute')`);
  await nudge(new Date().toISOString()); assert.equal((await see(sam, maya)).call, null); assert.equal((await see(maya, sam)).call, null); assert.match(calls(sam, maya), /true$/);
});
test('Somebody has just told Bella about a fight: no moment today', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya'], [], false, false); await sam.call('chat', { message: 'We had a fight about the dishes', mode: 'mediate', timezone: LA }); assert.match(calls(sam, maya), /true$/); assert.equal((await see(maya, sam)).call, null);
});
test('An evening has one call: two who are told “now” that day hear nothing about an empty frame', async () => {
  const zone = h => { const n = (new Date().getUTCHours() - h + 36) % 24 - 12; return n === 0 ? 'Etc/GMT' : `Etc/GMT${n > 0 ? '+' : '-'}${Math.abs(n)}`; }, tz = zone(20), [sam, maya] = await couple(['Sam', 'Maya'], [{ timezone: tz }, { timezone: tz }], false, false), day = dayIn(tz), daily = () => fetch(`${API}/functions/v1/belluh-nudges?force=daily&user=${maya.id}`, { method: 'POST', headers: { 'x-cron-secret': 'cron-test' } }).then(r => r.json());
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys(); await service.from('push_subscriptions').insert({ user_id: maya.id, endpoint: `http://127.0.0.1:3002/push/one-${maya.id.slice(0, 8)}`, p256dh: Buffer.from(ua.getPublicKey()).toString('base64url'), auth: crypto.randomBytes(16).toString('base64url') });
  sql(`insert into drawings (user_id, day, ink) values ('${sam.id}', '${day}', '${pack({ rule: 'plain', lines: [{ ink: 0, pts: [[100, 100, 0], [400, 300, 90], [500, 420, 180]] }] })}')`); sql(`insert into kiss_calls (a, b, day, at) values (least('${sam.id}'::uuid, '${maya.id}'), greatest('${sam.id}'::uuid, '${maya.id}'), '${day}', now() + interval '30 minutes')`);
  assert.equal((await daily()).frames_told, 0); sql(`delete from kiss_calls where a = least('${sam.id}'::uuid, '${maya.id}') and day = '${day}'`); assert.equal((await daily()).frames_told, 1, 'far apart, that one is theirs');
});
test('Bella knows how long it was and who let go, and only between the two of them', async () => {
  const LOG = process.env.GEMINI_LOG; if (!LOG) return; const told = () => JSON.stringify(fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean).map(x => JSON.parse(x)).filter(x => x.body?.contents).at(-1).body), [sam, maya] = await couple(['Sam', 'Maya'], [], false, false);
  await sam.call('chat', { message: 'What shall we eat?', timezone: LA }); assert.doesNotMatch(told(), /The kiss of the day/, 'nothing until there has been one'); await keep(sam, maya, 6.4); slip(maya, 2);
  await maya.call('chat', { message: 'How long was our kiss today?', timezone: LA }); assert.match(told(), /Today: 6\.4 seconds, Maya let go first\./); assert.match(told(), /Still owed[^.]*: Maya 2/); const [eve, dan] = await couple(['Eve', 'Dan'], [], false, false); await eve.call('chat', { message: 'And ours?', timezone: LA }); assert.doesNotMatch(told(), /The kiss of the day/); void dan;
});
