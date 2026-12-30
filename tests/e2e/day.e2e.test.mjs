// End-to-end: What day are you two on? (migration 20270101010000, docs/day.md), against the local stand-in (README.md). There's no function in front of the two
// things a link meets at, so this is where it's held to what anybody with the link may do, and to what nobody may: read a name or a day, answer twice, or take
// somebody else's name off a list.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
process.env.PLAYWRIGHT ??= 'data:text/javascript,export const chromium={launch:async()=>({close(){}})}';
const { API, jwt, service, sql } = await import('./people.mjs');

const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789', make = n => Array.from(crypto.randomBytes(n), b => LETTERS[b % 31]).join(''), sealed = (n = 60) => crypto.randomBytes(n).toString('base64url'), count = what => Number(sql(`select coalesce(sum(n), 0) from half_days where what = '${what}'`)), tableOf = owner => crypto.createHash('sha256').update(owner).digest('hex').slice(0, 24);
const ask = async (fn, body, ip = crypto.randomUUID(), role = 'anon') => { const r = await fetch(`${API}/rest/v1/rpc/day_${fn}`, { method: 'POST', headers: { apikey: jwt(role), ...(role === 'service_role' ? { authorization: `Bearer ${jwt(role)}` } : {}), 'x-forwarded-for': ip, 'content-type': 'application/json' }, body: JSON.stringify(body) }), t = await r.text(); return { http: r.status, size: t.length, data: t ? JSON.parse(t) : null }; };
const come = async (id, more = {}, ip) => { const mine = make(32), name = sealed(40), r = await ask('come', { p_id: id, p_mine: mine, p_name: name, p_brings: 6, ...more }, ip); return { ...r, mine: more.p_mine ?? mine, name }; };

test('A question nobody has answered was never here; the first answer counts, and either of them says which day it is', async () => {
  const id = make(12), was = count('day_answered'); assert.equal((await ask('look', { p_id: id })).data, null); const said = sealed(140), a = await ask('answer', { p_id: id, p_said: said }); assert.deepEqual(a.data, { ok: true }, JSON.stringify(a)); assert.deepEqual((await ask('look', { p_id: id })).data, { said, settled: null });
  assert.deepEqual((await ask('answer', { p_id: id, p_said: said })).data, { ok: true, taken: false }, 'a phone that wasn’t sure sends it again'); assert.deepEqual((await ask('answer', { p_id: id, p_said: sealed(140) })).data, { ok: false, taken: true }); assert.equal((await ask('look', { p_id: id })).data.said, said);
  assert.equal((await ask('settle', { p_id: id, p_side: 1 })).data, true); assert.equal((await ask('look', { p_id: id })).data.settled, 1); assert.equal((await ask('settle', { p_id: id, p_side: 7 })).data, false); assert.equal((await ask('settle', { p_id: make(12), p_side: 0 })).data, false); assert.equal(count('day_answered') - was, 1);
  assert.deepEqual(sql(`select string_agg(column_name, ',' order by column_name) from information_schema.columns where table_schema = 'public' and table_name = 'day_answers'`), 'created_at,id,said,settled', 'no address, no name, no day');
});
test('A table is there from the first guest on; a phone keeps its place, and may bring something else', async () => {
  const owner = make(32), id = tableOf(owner), was = ['day_table', 'day_guest', 'day_via'].map(count); assert.deepEqual((await ask('who', { p_id: id })).data, { rev: 0, all: 0, guests: [] }); const a = await come(id, { p_via: true }), b = await come(id, { p_brings: 0 }); assert.deepEqual([a.data.n, b.data.n], [1, 2]);
  let w = (await ask('who', { p_id: id })).data; assert.equal(w.all, 2); assert.deepEqual(w.guests.map(g => [g.n, g.brings]), [[2, 0], [1, 6]], 'the last one first'); assert.equal(w.guests[1].name, a.name); const same = await ask('who', { p_id: id, p_rev: w.rev }); assert.deepEqual(same.data, { rev: w.rev }); assert.ok(same.size < 30);
  const again = await come(id, { p_mine: a.mine, p_brings: 9 }); assert.equal(again.data.n, 1); w = (await ask('who', { p_id: id })).data; assert.equal(w.all, 2); assert.equal(w.guests.find(g => g.n === 1).brings, 9); assert.deepEqual(['day_table', 'day_guest', 'day_via'].map((x, i) => count(x) - was[i]), [1, 2, 1]);
  assert.ok(!sql(`select string_agg(mine, ',') from day_guests where id = '${id}'`).includes(a.mine), 'the number that shows whose place it is isn’t kept');
});
test('A name is taken off by whoever it is, or by the two whose evening it is, and by nobody else', async () => {
  const owner = make(32), id = tableOf(owner), a = await come(id), b = await come(id), c = await come(id); assert.equal((await ask('off', { p_id: id, p_key: b.mine, p_n: 1 })).data, false); assert.equal((await ask('off', { p_id: id, p_key: make(32), p_n: 1 })).data, false); assert.equal((await ask('off', { p_id: id, p_key: a.mine, p_n: 1 })).data, true); assert.equal((await ask('off', { p_id: id, p_key: owner, p_n: 2 })).data, true);
  assert.deepEqual((await ask('who', { p_id: id })).data.guests.map(g => g.n), [3]); assert.equal((await come(id)).data.n, 4, 'a number is given once'); assert.equal((await ask('keep', { p_id: id, p_key: c.mine, p_keep: false })).data, false, 'a guest can’t put it away'); assert.equal((await ask('keep', { p_id: id, p_key: owner, p_keep: false })).data, true); assert.equal((await ask('who', { p_id: id })).data.all, 0);
});
test('Nobody reads the tables behind it, and nobody writes to them but this way', async () => {
  for (const t of ['day_answers', 'day_tables', 'day_guests']) for (const role of ['anon', 'authenticated']) { const h = { apikey: jwt('anon'), authorization: `Bearer ${jwt(role)}`, 'content-type': 'application/json' }, r = await fetch(`${API}/rest/v1/${t}?select=*&limit=1`, { headers: h }); assert.ok([401, 403].includes(r.status), `${t} ${role} ${r.status}`); assert.ok([401, 403].includes((await fetch(`${API}/rest/v1/${t}`, { method: 'POST', headers: h, body: '{}' })).status), t); }
  assert.ok([401, 403, 404].includes((await ask('sweep', {})).http)); for (const [fn, body] of [['answer', { p_id: 'x', p_said: sealed(100) }], ['answer', { p_id: make(12), p_said: '<script>' }], ['come', { p_id: 'zz', p_mine: make(32), p_name: sealed(40), p_brings: 1 }], ['come', { p_id: tableOf('a'), p_mine: 'short', p_name: sealed(40), p_brings: 1 }], ['come', { p_id: tableOf('a'), p_mine: make(32), p_name: sealed(40), p_brings: 12 }]]) assert.equal((await ask(fn, body)).http, 400, `${fn} ${JSON.stringify(body)}`);
  assert.ok((await ask('answer', { p_id: make(12), p_said: sealed(900) })).http >= 400, 'and not a novel');
});
test('One address can’t fill it up, and a big party still fits', async () => {
  const ip = crypto.randomUUID(); let many = 0; for (let i = 0; i < 64; i++) if ((await ask('answer', { p_id: make(12), p_said: sealed(120) }, ip)).data.many) many++; assert.equal(many, 4);
  const owner = make(32), id = tableOf(owner); await come(id); sql(`insert into day_guests (id, n, mine, name, brings) select '${id}', n, encode(sha256(n::text::bytea), 'hex'), repeat('a', 60), 1 from generate_series(2, 500) n`); assert.equal((await come(id)).data.full, true); const w = (await ask('who', { p_id: id })).data; assert.equal(w.all, 500); assert.equal(w.guests.length, 60);
});
test('What’s old goes by itself; a table that’s theirs to keep stays', async () => {
  const old = make(12), young = make(12); for (const id of [old, young]) await ask('answer', { p_id: id, p_said: sealed(120) }); sql(`update day_answers set created_at = now() - interval '61 days' where id = '${old}'`); const keep = make(32), drop = make(32); for (const o of [keep, drop]) await come(tableOf(o)); assert.equal((await ask('keep', { p_id: tableOf(keep), p_key: keep, p_keep: true })).data, true); sql(`update day_tables set touched_at = now() - interval '400 days' where id in ('${tableOf(keep)}', '${tableOf(drop)}')`);
  assert.ok((await ask('sweep', {}, undefined, 'service_role')).data >= 2); assert.equal((await ask('look', { p_id: old })).data, null); assert.ok((await ask('look', { p_id: young })).data); assert.equal((await ask('who', { p_id: tableOf(keep) })).data.all, 1); assert.equal((await ask('who', { p_id: tableOf(drop) })).data.all, 0); void service;
});
