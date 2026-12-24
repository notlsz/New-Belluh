// End-to-end: Other Half's server (supabase/functions/belluh-half), against the same local stand-in as api.e2e.test.mjs
// (README.md). A half that's carried sealed, a vote that's looked at first, one tap each, and everything gone when it should be.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
process.env.PLAYWRIGHT ??= 'data:text/javascript,export const chromium={launch:async()=>({close(){}})}';   // people.mjs opens a browser; nothing here needs one
const { API, jwt, must, service, sql } = await import('./people.mjs');

const ask = async (q, body, { ip = crypto.randomUUID(), type = 'application/json' } = {}) => {
  const r = await fetch(`${API}/functions/v1/belluh-half?${new URLSearchParams(q)}`, { method: 'POST', headers: { origin: 'http://127.0.0.1:4175', 'x-forwarded-for': ip, ...(body instanceof FormData ? {} : { 'content-type': type }) }, body: body instanceof Uint8Array || body instanceof FormData ? body : JSON.stringify(body ?? {}) });
  const json = r.headers.get('content-type')?.includes('json'); return { http: r.status, bytes: json ? null : new Uint8Array(await r.arrayBuffer()), ...(json ? await r.json() : {}) };
};
const bytes = n => new Uint8Array(crypto.randomBytes(n)), BYTES = { type: 'application/octet-stream' }, proof = () => crypto.randomBytes(18).toString('base64url'), who = () => crypto.randomBytes(12).toString('hex');
const PICTURE = fs.readFileSync(new URL('./half-both.jpg', import.meta.url));
const form = (facts = {}, picture = PICTURE) => { const f = new FormData(); f.set('facts', JSON.stringify({ names: ['Maya', 'Dan'], told: [{ n: 9 }, { own: 'Hides the good snacks.' }], pair: 1, ends: 0.98, top: 0.1, lang: 'en', ...facts })); f.set('picture', new Blob([picture], { type: 'image/jpeg' }), 'both.jpg'); return f; };
const files = async () => (await fetch(`${API}/__storage`)).json(), days = what => Number(sql(`select coalesce(sum(n), 0) from half_days where what = '${what}'`));
const nudges = () => fetch(`${API}/functions/v1/belluh-nudges?force=halves`, { method: 'POST', headers: { 'x-cron-secret': 'cron-test' } }).then(r => r.json());

test('Half a face goes from one phone to the other, once, and nobody else can answer it', async () => {
  const mine = bytes(70_000), theirs = bytes(72_000), p = proof(), was = days('left');
  const { id, http } = await ask({ do: 'leave', proof: p, lang: 'ja' }, mine, BYTES); assert.equal(http, 200); assert.match(id, /^[a-z2-9]{12}$/);
  assert.deepEqual((await ask({ do: 'get', id, side: 'left' })).bytes, mine, 'every byte of it, as it was sealed');
  assert.equal((await ask({ do: 'get', id, side: 'right' })).http, 404); assert.equal((await ask({ do: 'look', id })).both, false);
  // Two answers at the same moment: one of them is the other half
  const two = await Promise.all([ask({ do: 'answer', id }, theirs, BYTES), ask({ do: 'answer', id }, bytes(72_000), BYTES)]); assert.deepEqual(two.map(r => r.http).sort(), [200, 409]);
  assert.equal((await ask({ do: 'answer', id }, bytes(5000), BYTES)).http, 409, 'and it stays that way');
  assert.equal((await ask({ do: 'look', id })).both, true); if (two[0].http === 200) assert.deepEqual((await ask({ do: 'get', id, side: 'right' })).bytes, theirs);
  assert.equal(days('left'), was + 1);
  // Only the link lets go of it early
  assert.equal((await ask({ do: 'drop', id, proof: proof() })).http, 403); assert.equal((await ask({ do: 'drop', id, proof: p })).http, 200);
  assert.equal((await ask({ do: 'get', id, side: 'left' })).http, 404); assert.ok(!(await files()).some(f => f.includes(id)));
});

test('What isn’t half a face isn’t carried', async () => {
  for (const [q, b] of [[{ do: 'leave', proof: 'x' }, bytes(9000)], [{ do: 'leave', proof: proof() }, bytes(300)], [{ do: 'leave', proof: proof() }, bytes(400_000)], [{ do: 'nothing' }, bytes(10)]]) assert.equal((await ask(q, b, BYTES)).http, 400);
  for (const id of ['', 'aaaaaaaaaaaa', "x' or 1=1", '../posters/x']) for (const q of [{ do: 'get', id, side: 'left' }, { do: 'look', id }, { do: 'answer', id }]) assert.equal((await ask(q, bytes(5000), BYTES)).http, 404, JSON.stringify(q));
});

test('A picture is looked at before it goes up, and a friend’s first tap is the one that counts', async () => {
  const up = await ask({ do: 'open' }, form()); assert.equal(up.http, 200, JSON.stringify(up)); assert.match(up.id, /^[a-z2-9]{10}$/);
  const asked = JSON.parse(fs.readFileSync(process.env.GEMINI_LOG, 'utf8').trim().split('\n').filter(l => l.includes('Hides the good snacks')).at(-1)).body;
  assert.equal(asked.contents[0].parts[0].inlineData.mimeType, 'image/jpeg'); assert.deepEqual(JSON.parse(asked.contents[0].parts[1].text), { names: ['Maya', 'Dan'], lines: ['', 'Hides the good snacks.'] });
  const a = who(), b = who(), first = await ask({ do: 'see', v: up.id }, { who: a });
  assert.deepEqual([first.names, first.told, first.pair, first.taps, first.mine, first.open], [['Maya', 'Dan'], [{ n: 9 }, { own: 'Hides the good snacks.' }], 1, [0, 0], null, true]); assert.ok(!('owner' in first)); assert.ok(Math.abs(Date.parse(first.closes) - Date.now() - 86_400_000) < 60_000);
  assert.equal((await fetch(first.picture)).status, 200, 'the picture is there for whoever has the link');
  assert.deepEqual((await ask({ do: 'tap', v: up.id }, { who: a, side: 1 })).taps, [0, 1]);
  const again = await ask({ do: 'tap', v: up.id }, { who: a, side: 0 }); assert.deepEqual([again.taps, again.mine], [[0, 1], 1], 'nobody taps twice');
  assert.deepEqual((await ask({ do: 'tap', v: up.id }, { who: b, side: 1 })).taps, [0, 2]); assert.equal((await ask({ do: 'see', v: up.id }, { who: b })).mine, 1);
  // A crowd at once: every tap is there
  await Promise.all(Array.from({ length: 24 }, (_, i) => ask({ do: 'tap', v: up.id }, { who: who(), side: i % 2 }))); assert.deepEqual((await ask({ do: 'see', v: up.id })).taps, [12, 14]);
  // After a day it's decided
  sql(`update half_votes set closes_at = now() - interval '1 minute' where id = '${up.id}'`);
  const late = await ask({ do: 'tap', v: up.id }, { who: who(), side: 0 }); assert.deepEqual([late.taps, late.mine, late.open], [[12, 14], null, false]);
  for (const bad of [{ who: 'x', side: 0 }, { who: who(), side: 2 }, {}]) assert.equal((await ask({ do: 'tap', v: up.id }, bad)).http, 400);
});

test('What shouldn’t go up doesn’t, and when nobody can look nothing goes up', async () => {
  const was = (await files()).length;
  assert.equal((await ask({ do: 'open' }, form({ told: [{ own: 'Refuse me' }, null] }))).http, 422); assert.equal((await ask({ do: 'open' }, form({ told: [{ own: 'Nobody looks' }, null] }))).http, 503);
  assert.equal((await ask({ do: 'open' }, form({ names: ['Maya', 'call 555-0100'] }))).http, 400, 'a name is a name'); assert.equal((await ask({ do: 'open' }, form({ names: ['Maya', ''] }))).http, 400);
  assert.equal((await ask({ do: 'open' }, form({}, Buffer.from('<svg onload=alert(1)>'.repeat(900))))).http, 400); assert.equal((await ask({ do: 'open' }, { facts: 1 })).http, 400);
  const link = await ask({ do: 'open' }, form({ told: [{ own: 'See belluh-prizes.com' }, null] })); assert.equal(link.http, 200); assert.equal((await ask({ do: 'see', v: link.id })).told[0], null, 'and nobody advertises on it');
  assert.equal((await files()).length, was + 1);
});

test('Anyone in the picture takes it down at once', async () => {
  const mine = await ask({ do: 'open' }, form()), theirs = await ask({ do: 'open' }, form()), { picture } = await ask({ do: 'see', v: theirs.id });
  assert.equal((await ask({ do: 'down', v: mine.id }, { owner: mine.owner })).http, 200); assert.equal((await ask({ do: 'see', v: mine.id })).http, 404);
  assert.equal((await ask({ do: 'down', v: theirs.id }, {})).http, 200, 'without having put it up'); assert.equal((await ask({ do: 'see', v: theirs.id })).http, 404); assert.equal((await fetch(picture)).status, 404); assert.equal(sql(`select count(*) from half_taps where vote = '${theirs.id}'`), '0');
  // One address can't go through everyone's
  const ip = crypto.randomUUID(), got = []; for (let i = 0; i < 8; i++) { const v = await ask({ do: 'open' }, form()); got.push((await ask({ do: 'down', v: v.id }, {}, { ip })).http); } assert.deepEqual(got, [200, 200, 200, 200, 200, 200, 429, 429]);
});

test('A script is stopped, a party isn’t', async () => {
  const ip = crypto.randomUUID(), r = await Promise.all(Array.from({ length: 84 }, () => ask({ do: 'leave', proof: proof() }, bytes(4100), { ...BYTES, ip }))); assert.equal(r.filter(x => x.http === 200).length, 80); assert.equal(r.filter(x => x.http === 429).length, 4);
  assert.equal(sql(`select count(*) from half_limits where k like '%${ip}%'`), '0', 'and no address is written down');
});

test('Nobody but the server reads any of it', async () => {
  const anon = { apikey: jwt('anon'), authorization: `Bearer ${jwt('anon')}` }, signed = { authorization: `Bearer ${jwt('authenticated', '11111111-1111-1111-1111-111111111111', 'maya@test.com')}` };
  for (const headers of [anon, signed]) {
    for (const t of ['half_packets', 'half_votes', 'half_taps', 'half_limits', 'half_days']) assert.ok([401, 403].includes((await fetch(`${API}/rest/v1/${t}?select=*`, { headers })).status), t);
    for (const [f, b] of [['half_tap', { p_vote: 'a', p_who: 'b', p_side: 0 }], ['half_count', { p_what: 'x' }], ['half_allowed', { p_key: 'x', p_max: 1, p_minutes: 1 }]]) assert.ok([401, 403, 404].includes((await fetch(`${API}/rest/v1/rpc/${f}`, { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(b) })).status), f);
  }
  assert.deepEqual(await (await fetch(`${API}/rest/v1/rpc/admin_half_days`, { method: 'POST', headers: { ...signed, 'content-type': 'application/json' }, body: '{}' })).json(), [], 'the numbers are for one person');
  assert.equal((await fetch(`${API}/storage/v1/object/halves/x.left`, { headers: signed })).status, 403);
});

test('A week, and then it’s gone, file and all', async () => {
  const { id } = await ask({ do: 'leave', proof: proof() }, bytes(9000), BYTES), v = await ask({ do: 'open', via: 'abcdefghjk' }, form()), keep = await ask({ do: 'leave', proof: proof() }, bytes(9000), BYTES);
  assert.ok(days('votes_via_vote') > 0, 'and what one vote brought in is counted');
  sql(`update half_packets set created_at = now() - interval '8 days' where id = '${id}'`); sql(`update half_votes set created_at = now() - interval '8 days' where id = '${v.id}'`); sql(`update half_limits set at = now() - interval '2 days'`);
  assert.equal((await ask({ do: 'get', id, side: 'left' })).http, 404, 'already, before anything is swept'); assert.equal((await ask({ do: 'see', v: v.id })).http, 404);
  const s = await nudges(); assert.equal(s.halves_dropped, 1); assert.equal(s.votes_dropped, 1);
  const left = await files(); assert.ok(!left.some(f => f.includes(id) || f.includes(v.id))); assert.ok(left.some(f => f.includes(keep.id))); assert.equal(sql('select count(*) from half_limits'), '0');
  assert.equal((await must(service.from('half_packets').select('id').eq('id', keep.id))).length, 1);
});
