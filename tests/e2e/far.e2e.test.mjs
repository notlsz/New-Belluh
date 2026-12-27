// End-to-end: from afar (migration 20261231020000, _shared/kisscall.ts; docs/afar.md), against the local stand-in (README.md): what's kept of a thumb each on two phones, the gap
// that the next real one closes, the room only the two of them can ask for, and whose phone rings when.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
process.env.PLAYWRIGHT ??= 'data:text/javascript,export const chromium={launch:async()=>({close(){}})}';
const { API, couple, must, people, service, sql } = await import('./people.mjs');

const TZ = 'America/Los_Angeles', dayAt = (n = 0, tz = TZ) => new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(Date.now() + n * 86_400_000), REAL = 'k1-28k-012-4-8888-484-343', LONG = 'k1-5vc-012-4-8888-48432112-34311111', FAR = 'k1-28k-212-4-8888-484-343';
const rpc = (p, fn, args) => p.db.rpc(fn, args), day = (p, them) => must(rpc(p, 'kiss_day', { p_day: dayAt(), p_partner: them.id }));
const keep = (p, them, line, ms, more = {}) => rpc(p, 'kiss_keep', { p_id: crypto.randomUUID(), p_day: dayAt(), p_tz: TZ, p_at: Date.now(), p_line: line, p_ms: ms, p_act: 2, p_partner: them.id, ...more });
const pushes = () => fs.readFileSync(process.env.GEMINI_LOG, 'utf8').split('\n').filter(l => l.includes('/push/')).length;
const rings = async p => { const key = crypto.createECDH('prime256v1'); key.generateKeys(); await must(service.from('push_subscriptions').insert({ user_id: p.id, endpoint: `http://127.0.0.1:3002/push/${crypto.randomUUID()}`, p256dh: key.getPublicKey('base64url'), auth: crypto.randomBytes(16).toString('base64url') })); };

test('Held from afar: kept once however often it’s sent, not a kiss, pays for nothing, and it has a gap', async () => {
  const [a, b] = await couple(['Maya', 'Dan'], [], false); sql(`update kisses set day = date '${dayAt()}' - 40 where owner = '${a.id}'`); assert.equal((await day(a, b)).days, 40, 'the last one was forty days ago'); const id = crypto.randomUUID(), line = `${FAR}-14`;
  const x = await must(keep(a, b, line, 2900, { p_id: id, p_far: 40 })), y = await must(keep(b, a, line, 2900, { p_id: id, p_far: 40 })); assert.deepEqual([x.n, x.gaps, x.paid, x.closed, x.today.length, x.today[0].far, x.today[0].closed], [1, 1, 0, 0, 1, 40, false]); assert.equal(y.today.length, 1);
  assert.equal(x.today[0].owner, [a.id, b.id].sort()[0], 'the left thumb is the same one’s on both phones'); assert.equal(y.best, 2900);
  assert.ok((await keep(a, b, FAR, 2900, { p_far: 3 })).error, 'the line says so as well'); assert.ok((await keep(a, b, line, 2900)).error); assert.ok((await keep(a, b, `${FAR}-!!`, 2900, { p_far: 3 })).error);
});

test('The next real one closes the gaps, a second each, the oldest first', async () => {
  const [a, b] = await couple(['Maya', 'Dan'], [], false); for (let i = 0; i < 5; i++) await must(keep(i % 2 ? a : b, i % 2 ? b : a, `${FAR}-${i}`, 2900, { p_far: i, p_at: Date.now() - (9 - i) * 60_000 }));
  const k = await must(keep(a, b, REAL, 2900)); assert.deepEqual([k.closed, k.gaps, k.days], [2, 3, 0]); const open = sql(`select string_agg(far::text, ',' order by at) from kisses where owner in ('${a.id}','${b.id}') and far is not null and closed_at is null`); assert.equal(open, '2,3,4');
  const l = await must(keep(b, a, LONG, 7608)); assert.deepEqual([l.closed, l.gaps], [3, 0]); const all = await must(rpc(b, 'kisses_all', { p_partner: a.id, p_before: null, p_n: 50 })); assert.ok(all.filter(x => x.far !== null).every(x => x.closed));
});

test('A room only the two of them can ask for, and whether the other one is in it', async () => {
  const [a, b] = await couple(['Maya', 'Dan'], [], false), [eve] = await people(['Eve']), x = await must(rpc(a, 'far_open', { p_day: dayAt(), p_partner: b.id })), y = await must(rpc(b, 'far_open', { p_day: dayAt(), p_partner: a.id }));
  assert.equal(x.room, y.room); assert.deepEqual([x.side, y.side].sort(), [0, 1]); assert.equal(x.side, a.id < b.id ? 0 : 1); assert.equal(await must(rpc(eve, 'far_open', { p_day: dayAt(), p_partner: b.id })), null); assert.equal((await a.db.from('fars').select('*')).error?.code, '42501');
  assert.ok((await day(a, b)).far > Date.now() - 60_000, 'Dan is there'); assert.equal((await day(b, a)).far, null, 'and that’s himself'); await must(rpc(b, 'far_shut', { p_partner: a.id })); assert.equal((await day(a, b)).far, null);
  sql(`update fars set at = now() - interval '13 hours' where a in ('${a.id}','${b.id}')`); assert.notEqual((await must(rpc(a, 'far_open', { p_day: dayAt(), p_partner: b.id }))).room, x.room, 'an old one leads nowhere');
});

test('The other one’s phone says so, once in ten minutes, never where it’s night, never where somebody may be afraid', async () => {
  const noon = ['Pacific/Kiritimati', 'Pacific/Auckland', 'Asia/Tokyo', 'Asia/Kolkata', 'Europe/Paris', 'Atlantic/Azores', 'America/Sao_Paulo', 'America/New_York', 'America/Los_Angeles', 'Pacific/Honolulu'], hour = z => +new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', hourCycle: 'h23' }).format(new Date()), awake = noon.find(z => hour(z) >= 10 && hour(z) < 20), night = noon.find(z => hour(z) >= 23 || hour(z) < 6);
  const [a, b] = await couple(['Maya', 'Dan'], [{}, { timezone: awake }], false); await rings(b); await must(rpc(a, 'far_open', { p_day: dayAt(), p_partner: b.id })); const n = pushes(); assert.equal((await a.call('far_call')).told, true); assert.equal(pushes(), n + 1); assert.equal((await a.call('far_call')).told, false); assert.equal(pushes(), n + 1, 'once in ten minutes');
  sql(`update fars set called_at = null`); await must(service.from('journal_entries').insert({ user_id: b.id, content: 'I am scared of her, she hit me again last night', type: 'text', is_shared: false })); const r = await a.call('far_call'); assert.deepEqual(r, { told: false }, 'and nobody is told why'); assert.equal(pushes(), n + 1);
  if (night) { const [c, d] = await couple(['Ana', 'Leo'], [{}, { timezone: night }], false); await rings(d); await must(rpc(c, 'far_open', { p_day: dayAt(), p_partner: d.id })); assert.deepEqual(await c.call('far_call'), { told: false }, 'a clock that has moved is theirs to tell'); await must(keep(c, d, `${FAR}-3`, 2900, { p_far: 3 })); const z = await c.call('far_call'); assert.equal(z.told, false); assert.match(z.asleep, /^\d\d:\d\d$/); assert.equal(pushes(), n + 1); }
});

test('Two who know that they’re apart have a moment too, when both are awake, and an evening still has one call', async () => {
  const [a, b] = await couple(['Maya', 'Dan'], [{ timezone: 'America/Los_Angeles' }, { timezone: 'Europe/Paris' }], false), nudge = at => fetch(`${API}/functions/v1/belluh-nudges?force=kiss&at=${encodeURIComponent(at.toISOString())}`, { headers: { 'x-cron-secret': 'cron-test' } }).then(r => r.json());
  const noon = new Date(`${dayAt(1)}T15:00:00Z`), calls = () => must(service.from('kiss_calls').select('*').in('a', [a.id, b.id]).in('b', [a.id, b.id])); await nudge(noon); assert.deepEqual(await calls(), [], 'not before both know that they’re apart'); await must(keep(a, b, `${FAR}-1`, 2900, { p_far: 1, p_at: Date.now() - 3 * 86_400_000, p_day: dayAt(-3) })); await nudge(noon); const [c] = await must(service.from('kiss_calls').select('*').in('a', [a.id, b.id]).in('b', [a.id, b.id])); assert.equal(c.far, true); const h = z => { const [x, y] = new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(c.at)).split(':').map(Number); return x + y / 60; };
  for (const z of ['America/Los_Angeles', 'Europe/Paris']) assert.ok(h(z) >= 8.4 && h(z) <= 21.6, `${z} ${h(z)}`); await rings(a); await rings(b); const n = pushes(); sql(`update kiss_calls set at = '${noon.toISOString()}' where a = '${c.a}' and b = '${c.b}'`); await nudge(new Date(noon.getTime() + 60_000)); assert.equal(pushes(), n + 2, 'both at once');
  sql(`update kiss_calls set told_at = now() - interval '1 minute', at = now() - interval '1 minute' where a = '${c.a}' and b = '${c.b}'`); for (const [x, y] of [[a, b], [b, a]]) { const d = await day(x, y); assert.ok(d.call); assert.equal(d.apart, true); }
  const k = await must(keep(a, b, `${FAR}-14`, 2900, { p_far: 40 })); assert.ok(k.today[0].late >= 50 && k.today[0].late < 90, String(k.today[0].late));
});

test('Home begins with two phones for two who live in two places, or who did it that way last; never because somebody’s clock has moved', async () => {
  const [a, b] = await couple(['Maya', 'Dan'], [{ timezone: 'America/Los_Angeles' }, { timezone: 'Asia/Tokyo' }], false); assert.equal((await day(a, b)).away, false, 'another time zone is theirs to tell');
  assert.equal((await must(keep(a, b, `${FAR}-3`, 2900, { p_far: 3 }))).away, true); assert.equal((await day(b, a)).away, true); assert.equal((await must(keep(b, a, REAL, 2900))).away, false, 'they’re in one room again');
  const lives = (p, lat, lng) => must(service.from('date_prefs').upsert({ user_id: p.id, place: 'x', lat, lng }, { onConflict: 'user_id' })); await lives(a, 37.76, -122.42); await lives(b, 37.8, -122.27); assert.equal((await day(a, b)).away, false, 'across the bay is one place'); await lives(b, 34.05, -118.24); assert.equal((await day(a, b)).away, true); assert.equal((await day(b, a)).away, true);
  // One clock and two cities: their moment is an evening like anybody's, and it says so
  sql(`update agent_settings set timezone = 'America/Los_Angeles' where user_id in ('${a.id}', '${b.id}')`); const noon = new Date(`${dayAt(1)}T20:00:00Z`); await fetch(`${API}/functions/v1/belluh-nudges?force=kiss&at=${encodeURIComponent(noon.toISOString())}`, { headers: { 'x-cron-secret': 'cron-test' } });
  assert.equal((await must(service.from('kiss_calls').select('far').in('a', [a.id, b.id]).in('b', [a.id, b.id])))[0].far, true); const [eve] = await people(['Eve']); assert.equal((await day(eve, a)).away, false, 'nobody else’s to know');
});
