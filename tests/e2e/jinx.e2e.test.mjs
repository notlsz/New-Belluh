// End-to-end: Jinx's two functions (supabase/migrations/20261226030000_jinx.sql) as two people and a stranger, against the local stand-in (README.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
process.env.PLAYWRIGHT ??= 'data:text/javascript,export const chromium={launch:async()=>({close(){}})}';
const { couple, people, sql } = await import('./people.mjs');
const day = n => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10), TODAY = day(0);
const see = async (p, partner, d = TODAY) => { const { data, error } = await p.db.rpc('jinx_day', { p_day: d, p_partner: partner }); assert.ifError(error); return data; }, play = (p, picks, partner, d = TODAY) => p.db.rpc('jinx_play', { p_day: d, p_picks: picks, p_partner: partner });

test('Sealed until both have played, and then open to both', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya'], [], false); assert.deepEqual(await see(sam, maya.id), { mine: null, played: false, theirs: null, run: 0, called: null });
  const first = await play(sam, [0, 1, 0, 1, 0], maya.id); assert.ifError(first.error); assert.deepEqual(first.data, { mine: [0, 1, 0, 1, 0], played: false, theirs: null, run: 0, called: null });
  assert.deepEqual(await see(maya, sam.id), { mine: null, played: true, theirs: null, run: 0, called: null }, 'she’s told that he played, not what'); const { data: peek } = await maya.db.from('jinx').select('*'); assert.deepEqual(peek, [], 'and the table says no more');
  assert.deepEqual((await play(maya, [0, 1, 1, 1, 1], sam.id)).data, { mine: [0, 1, 1, 1, 1], played: true, theirs: [0, 1, 0, 1, 0], run: 1, called: null }); assert.deepEqual((await see(sam, maya.id)).theirs, [0, 1, 1, 1, 1]);
  assert.deepEqual((await play(sam, [1, 1, 1, 1, 1], maya.id)).data.mine, [0, 1, 0, 1, 0], 'once a day, and it isn’t taken back');
});

test('Days in a row are days both played, up to yesterday until today is in', async () => {
  const [a, b] = await couple(['Ana', 'Leo'], [], false); for (const n of [1, 2, 3, 5]) for (const p of [a, b]) sql(`insert into jinx (user_id, day, picks) values ('${p.id}', '${day(n)}', '{0,0,0,0,0}')`); sql(`insert into jinx (user_id, day, picks) values ('${a.id}', '${day(4)}', '{0,0,0,0,0}')`);
  assert.equal((await see(a, b.id)).run, 3); await play(a, [0, 0, 0, 0, 0], b.id); assert.equal((await see(b, a.id)).run, 3); assert.equal((await play(b, [0, 0, 0, 0, 0], a.id)).data.run, 4);
});

test('A stranger is told nothing, and nobody plays another day or another game', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya'], [], false), [eve] = await people(['Eve']); await play(sam, [0, 1, 0, 1, 0], maya.id); await play(eve, [0, 0, 0, 0, 0], sam.id); assert.deepEqual(await see(eve, sam.id), { mine: [0, 0, 0, 0, 0], played: false, theirs: null, run: 0, called: null });
  for (const [picks, d] of [[[0, 1, 0, 1, 0], day(4)], [[0, 1, 0, 1, 0], day(-4)], [[0, 1, 0], TODAY], [[0, 1, 0, 1, 7], TODAY], [[0, 1, 0, 1, null], TODAY]]) assert.ok((await play(maya, picks, sam.id, d)).error, JSON.stringify([picks, d]));
  assert.ok((await maya.db.from('jinx').insert({ user_id: maya.id, day: TODAY, picks: [0, 0, 0, 0, 0] })).error); const { data: own } = await sam.db.from('jinx').select('day, picks'); assert.deepEqual(own, [{ day: TODAY, picks: [0, 1, 0, 1, 0] }], 'his own are his to download');
});
