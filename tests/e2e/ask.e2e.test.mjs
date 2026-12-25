// End-to-end: Plot Twist's server (supabase/functions/belluh-ask), against the same local stand-in as api.e2e.test.mjs (README.md). A quiz goes
// from one phone to another sealed, its sender sees how it's going and nobody else does, a no is the end of it, and "Again?" is told only twice.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
process.env.PLAYWRIGHT ??= 'data:text/javascript,export const chromium={launch:async()=>({close(){}})}';   // people.mjs opens a browser; nothing here needs one
const { API, jwt, sql } = await import('./people.mjs');

const ask = async (what, body = {}, ip = crypto.randomUUID()) => { const r = await fetch(`${API}/functions/v1/belluh-ask`, { method: 'POST', headers: { origin: 'http://127.0.0.1:4175', 'x-forwarded-for': ip, 'content-type': 'application/json' }, body: JSON.stringify({ do: what, ...body }) }); return { http: r.status, ...(await r.json()) }; };
const sealed = (n = 180) => crypto.randomBytes(n).toString('base64url'), days = what => Number(sql(`select coalesce(sum(n), 0) from half_days where what = '${what}'`)), row = (id, c) => sql(`select ${c} from asks where id = '${id}'`);
const nudges = () => fetch(`${API}/functions/v1/belluh-nudges?force=halves`, { method: 'POST', headers: { 'x-cron-secret': 'cron-test' } }).then(r => r.json());

test('It goes over sealed, and whoever sent it sees each tap', async () => {
  const s = sealed(), was = days('asks'), { id, owner, http } = await ask('leave', { sealed: s, lang: 'ko' }); assert.equal(http, 200); assert.match(id, /^[a-z2-9]{12}$/); assert.match(owner, /^[a-z2-9]{32}$/); assert.equal(days('asks'), was + 1);
  assert.ok(!sql(`select owner from asks where id = '${id}'`).includes(owner), 'the server keeps only a hash of it');
  let me = await ask('look', { id, owner }); assert.deepEqual([me.opened, me.step, me.answer, me.here, me.sealed], [null, 0, null, false, null]);
  const got = await ask('open', { id }); assert.equal(got.sealed, s); assert.equal(got.live, true, 'the one who sent it is looking'); assert.equal(got.first, undefined);
  me = await ask('look', { id, owner }); assert.ok(me.opened); assert.equal(me.here, true);
  const picks = [sealed(40), sealed(41), sealed(42)]; assert.deepEqual(Object.keys(await ask('step', { id, step: 1, maybes: 0 })).sort(), ['http', 'live']);
  for (let i = 0; i < 3; i++) { assert.equal((await ask('step', { id, step: 2 + i, maybes: 0, picks: picks[i] })).http, 200); me = await ask('look', { id, owner }); assert.deepEqual([me.step, me.picks], [2 + i, picks[i]]); }
  const played = days('asks_played'); await ask('step', { id, step: 5, maybes: 0 }); await ask('step', { id, step: 5, maybes: 4 }); await ask('step', { id, step: 1, maybes: 1 }); me = await ask('look', { id, owner }); assert.deepEqual([me.step, me.maybes, me.picks], [5, 4, picks[2]], 'never back'); assert.equal(days('asks_played'), played + 1);
  // Yes, once. Whoever answers second hears what the first answer was.
  const last = sealed(44), two = await Promise.all([ask('say', { id, yes: true, picks: last }), ask('say', { id, yes: false })]); assert.deepEqual(two.map(r => r.http).sort(), [200, 409]); assert.equal(two[0].answer, two[1].answer);
  assert.equal((await ask('step', { id, step: 5, maybes: 9 })).http, 404, 'and nothing moves after it');
});

test('Only its sender sees how it’s going, or takes it back', async () => {
  const { id, owner } = await ask('leave', { sealed: sealed() }), other = (await ask('leave', { sealed: sealed() })).owner;
  assert.equal((await ask('look', { id, owner: other })).http, 404); assert.equal((await ask('look', { id, owner: 'x' })).http, 400); assert.equal((await ask('drop', { id, owner: other })).http, 404); assert.equal((await ask('look', { id, owner, full: true })).sealed.length, 240);
  assert.equal((await ask('drop', { id, owner })).http, 200); assert.equal((await ask('open', { id })).http, 404);
  // Nor does anyone signed in, or not, reach the table past the function
  for (const role of ['anon', 'authenticated']) for (const p of ['asks?select=*', 'rpc/ask_open']) { const r = await fetch(`${API}/rest/v1/${p}`, { method: p.startsWith('rpc') ? 'POST' : 'GET', headers: { apikey: jwt('anon'), authorization: `Bearer ${jwt(role, role === 'anon' ? '' : crypto.randomUUID())}`, 'content-type': 'application/json' }, ...(p.startsWith('rpc') ? { body: JSON.stringify({ p_id: id }) } : {}) }); assert.ok(r.status >= 400, `${role} ${p} ${r.status}`); }
});

test('A no is the end of it: what was sealed goes with it, and the sender is told', async () => {
  const { id, owner } = await ask('leave', { sealed: sealed() }), was = days('asks_no'); await ask('open', { id }); await ask('step', { id, step: 5, maybes: 0, picks: sealed(40) });
  assert.equal((await ask('say', { id, yes: false, picks: sealed(40) })).answer, 'no'); assert.equal(row(id, "coalesce(sealed, 'gone') || coalesce(picks, 'gone')"), 'gonegone'); assert.equal(days('asks_no'), was + 1);
  assert.equal((await ask('look', { id, owner })).answer, 'no'); const again = await ask('open', { id }); assert.deepEqual([again.answer, again.sealed], ['no', null]); assert.equal((await ask('again', { id, yes: true })).http, 404, 'and there is no "again" to a no');
});

test('“Again?” is told only when both say it, and to both', async () => {
  const make = async () => { const x = await ask('leave', { sealed: sealed() }); await ask('say', { id: x.id, yes: true, picks: sealed(40) }); return x; };
  const a = await make(); assert.equal((await ask('again', { id: a.id, yes: false, owner: a.owner })).again, 'said'); assert.equal((await ask('again', { id: a.id, yes: true })).again, 'said', 'one of them would rather not, and the other is told nothing'); assert.equal((await ask('open', { id: a.id })).again, 'said'); assert.equal((await ask('look', { id: a.id, owner: a.owner })).again, 'said');
  const b = await make(), was = days('asks_again'); assert.equal((await ask('look', { id: b.id, owner: b.owner })).again, null); await ask('again', { id: b.id, yes: true }); assert.equal((await ask('look', { id: b.id, owner: b.owner })).again, null, 'she isn’t told that he answered'); assert.equal((await ask('again', { id: b.id, yes: true, owner: b.owner })).again, 'both'); assert.equal((await ask('open', { id: b.id })).again, 'both'); assert.equal(days('asks_again'), was + 1);
  assert.equal((await ask('again', { id: b.id, yes: false })).again, 'both', 'and it isn’t taken back');
});

test('What isn’t one of ours isn’t carried, and nobody floods it', async () => {
  for (const b of [{}, { sealed: 'short' }, { sealed: 'x'.repeat(1700) }, { sealed: `${sealed()}<script>` }, { sealed: { a: 1 } }]) assert.equal((await ask('leave', b)).http, 400, JSON.stringify(b).slice(0, 60));
  for (const id of ['', 'aaaa', "x' or 1=1 --", null, 7]) for (const what of ['open', 'step', 'say', 'look', 'again', 'drop']) assert.equal((await ask(what, { id, yes: true, step: 1 })).http, 400); assert.equal((await ask('open', { id: 'abcdefghjkmn' })).http, 404); assert.equal((await ask('nothing', { id: 'abcdefghjkmn' })).http, 400);
  const ip = crypto.randomUUID(); let many = 0; for (let i = 0; i < 44; i++) if ((await ask('leave', { sealed: sealed(60) }, ip)).http === 429) many++; assert.equal(many, 4);
});

test('Everything goes when it should: two weeks unanswered, two days after a no, long after a yes', async () => {
  const at = async (answer, days) => { const x = await ask('leave', { sealed: sealed() }); if (answer) await ask('say', { id: x.id, yes: answer === 'yes', picks: sealed(40) }); sql(`update asks set created_at = now() - interval '${days} days'${answer ? `, answered_at = now() - interval '${days} days'` : ''} where id = '${x.id}'`); return x; };
  const keep = [await at(null, 13), await at('no', 1), await at('yes', 44)], go = [await at(null, 15), await at('no', 3), await at('yes', 46)]; for (const x of go) assert.equal((await ask('open', { id: x.id })).http, 404, 'closed even before it’s swept');
  const r = await nudges(); assert.ok((r.asks_dropped ?? r.results?.asks_dropped) >= 3, JSON.stringify(r).slice(0, 300)); for (const x of go) assert.equal(row(x.id, 'count(*)'), '0'); for (const x of keep) assert.equal(row(x.id, 'count(*)'), '1');
});
