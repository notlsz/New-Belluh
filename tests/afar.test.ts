import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GONE, QUIET, Room, type Told } from '../src/lib/far/room.ts';
import { Hold } from '../src/lib/kiss/hold.ts';
import { read, write, type Side } from '../src/lib/kiss/kiss.ts';
import { apartOf } from '../src/lib/kiss/print.ts';
import { farIn, farLink, newRoom } from '../src/lib/far/link.ts';
import { realFirst } from '../src/lib/kiss/wall.ts';

/** Two phones and the line between them, with a clock of their own each and a line that takes its time */
function two({ skew = 0, delay = 40, days = 12 as number | null } = {}) {
  let t = 1000; const queue: { at: number; to: 0 | 1 | 2; w: unknown }[] = [], heard: [Told[], Told[]] = [[], []], all: Room[] = []; let cut = false;
  const out = (from: Side) => (w: unknown) => { if (cut) return; for (const to of [0, 1, 2] as const) if (to !== from && all[to]) queue.push({ at: t + delay, to, w: JSON.parse(JSON.stringify(w)) }); };
  all.push(new Room({ id: 'aaaa', side: 0, me: { name: 'Maya', color: 'ballet' }, days, out: out(0), now: () => t }), new Room({ id: 'bbbb', side: 1, me: { name: 'Dan', color: null }, out: out(1), now: () => t + skew }));
  all[0].on(e => heard[0].push(e)); all[1].on(e => heard[1].push(e));
  const pass = (ms: number) => { const end = t + ms; while (t < end) { t += 5; for (let i = 0; i < queue.length; i++) if (queue[i].at <= t) { const q = queue.splice(i--, 1)[0]; all[q.to].got(q.w); } if (t % 250 === 0) for (const r of all) r.tick(); } };
  return { a: all[0], b: all[1], all, out, heard, pass, clock: () => t, cut: (v: boolean) => { cut = v; } };
}

test('Both are there, know each other’s name, how long it’s been and what time it is for the other', () => {
  const x = two({ skew: 5_000_000 }); assert.equal(x.a.here, 'out'); x.a.open(); x.b.open(); x.pass(600);
  assert.deepEqual([x.a.here, x.b.here, x.a.them.name, x.b.them.name, x.b.them.color, x.b.days], ['in', 'in', 'Dan', 'Maya', 'ballet', 12]); assert.ok(Math.abs(x.a.skew - 5_000_000) < 6 && Math.abs(x.b.skew + 5_000_000) < 6, String(x.a.skew));
});

test('A thumb on each, and both phones make the same thing of it', () => {
  const x = two({ skew: 80_000 }); x.a.open(); x.b.open(); x.pass(900); const H = [new Hold('hands', 100), new Hold('hands', 100)], at = (s: Side) => x.clock() + (s ? 80_000 : 0), over: [number, number][] = [];
  x.a.on(e => { const h = H[0]; if (e.k === 'down') h.press(-9, 1, e.x * 100, e.y * 100, e.t); if (e.k === 'up') h.lift(-9, e.t); if (e.k === 'sec') h.told(1, e.i, e.m); });
  x.b.on(e => { const h = H[1]; if (e.k === 'down') h.press(-9, 0, e.x * 100, e.y * 100, e.t); if (e.k === 'up') h.lift(-9, e.t); if (e.k === 'sec') h.told(0, e.i, e.m); });
  H[0].press(1, 0, 10, 0, at(0)); x.a.down(.1, 0); x.pass(3200); assert.equal(x.b.here, 'down'); H[1].press(1, 1, 0, 20, at(1)); x.b.down(0, .2); x.pass(60);
  assert.deepEqual(H.map(h => h.phase), ['both', 'both']); for (let i = 0; i < 7; i++) { x.pass(1000); x.a.sec(i, 2); x.b.sec(i, 5); H[0].tick(at(0)); H[1].tick(at(1)); }
  H[1].lift(1, at(1)); x.b.up(); for (let i = 0; i < 20; i++) { x.pass(50); H[0].tick(at(0)); H[1].tick(at(1)); } const [k, l] = H.map(h => h.result!); over.push([k.ms, l.ms]);
  assert.ok(k.ms > 7000 && Math.abs(k.ms - l.ms) < 12, over.join()); assert.deepEqual([k.let, l.let, k.first, l.first, k.wait], [1, 1, 0, 0, l.wait]); assert.ok(Math.abs(k.wait - 3200) <= 100); assert.deepEqual([k.shake[1].slice(0, 6), l.shake[0].slice(0, 6)], [[5, 5, 5, 5, 5, 5], [2, 2, 2, 2, 2, 2]]);
  // The one who asked has the last word, so it's one picture on both
  const line = write({ ...k, far: 12 }); x.a.done('0b0e7a52-9d0a-4d39-9c4b-0d9b7a2c1e55', line); x.pass(100); const last = x.heard[1].at(-1)!; assert.ok(last.k === 'done' && last.line === line); assert.equal(read(line)!.far, 12);
});

test('A tunnel, a pocket, a phone switched off: it ends, on both, about when it did', () => {
  const x = two(); x.a.open(); x.b.open(); x.pass(600); x.a.down(0, 0); x.b.down(0, 0); x.pass(100); assert.deepEqual([x.a.here, x.b.here], ['down', 'down']); x.cut(true); x.pass(QUIET + 600);
  for (const h of x.heard) assert.ok(h.some(e => e.k === 'up')); assert.deepEqual([x.a.here, x.b.here], ['out', 'out']); x.a.up(); x.cut(false); x.pass(4000); assert.deepEqual([x.a.here, x.b.here], ['down', 'in'], 'and they find each other again: a thumb that never went up is still there');
  x.b.bye(); x.pass(100); assert.equal(x.a.here, 'out');
});

test('A link that went round: the first two are together, and the third is told', () => {
  const x = two(); x.a.open(); x.b.open(); x.pass(500); let t = 0; const c = new Room({ id: 'cccc', side: 1, me: { name: 'Eve', color: null }, out: w => { x.a.got(w); x.b.got(w); }, now: () => x.clock() + t }); x.all.push(c); c.open(); x.pass(300);
  assert.equal(c.full, true); assert.equal(c.here, 'out'); assert.deepEqual([x.a.them.name, x.b.them.name], ['Dan', 'Maya']); c.down(0, 0); x.pass(100); assert.equal(x.a.here, 'in', 'a stranger’s thumb is nobody’s'); t = 0;
  // When the second one is gone, there's room
  x.b.bye(); x.pass(GONE); assert.equal(x.a.them.name, 'Eve'); assert.equal(c.full, false);
});

test('Whatever a stranger sends, nothing of it is believed', () => {
  const said: unknown[] = [], r = new Room({ id: 'aaaa', side: 1, me: { name: '', color: null }, out: w => said.push(w), now: () => 50 }); r.on(e => said.push(e));
  for (const w of [null, 7, 'x', [], {}, { f: 'bbbb' }, { f: 'bbbb', s: 1, k: 'hi' }, { f: '<b>', s: 0, k: 'hi' }, { f: 'bbbb', s: 0, k: 'done', id: 'x', l: 'k1' }, { f: 'bbbb', s: 0, k: 'down', x: 9e9, y: NaN }]) r.got(w); assert.deepEqual(said, []); assert.equal(r.here, 'out');
  r.got({ f: 'bbbb', s: 0, k: 'hi', n: '<script>alert(1)</script> or a very very very long name indeed', c: 'red;x', d: -4 }); assert.equal(r.here, 'in'); assert.ok(!/[<>]/.test(r.them.name) && r.them.name.length <= 24, r.them.name); assert.deepEqual([r.them.color, r.days], [null, 0]);
  r.got({ f: 'bbbb', s: 0, k: 'down', x: 9e9, y: 'a', t: 1e12 }); const d = said.at(-1) as any; assert.deepEqual([d.k, d.x, d.y, d.t], ['down', 4, 0, 50]);
});

test('A gap is as wide as the days, never without a picture, and a line without one has none', () => {
  assert.equal(apartOf(undefined), 0); const w = [0, 1, 7, 30, 365].map(apartOf); assert.deepEqual([...w].sort((a, b) => a - b), w); assert.ok(w[0] > .04 && w[4] < .27);
  const k = { ms: 4200, act: 'hands' as const, first: 0 as const, let: 1 as const, wait: 300, at: [[0, 0], [1, 1]] as [[number, number], [number, number]], shake: [[1, 2, 3, 4, 5], [0, 0, 0, 0, 0]] as [number[], number[]] };
  assert.equal(read(write(k))!.far, undefined); assert.ok(!('far' in read(write(k))!)); for (const far of [0, 12, 400, 999]) assert.equal(read(write({ ...k, far }))!.far, far); assert.equal(read(write({ ...k, far: 5000 }))!.far, 999); assert.equal(read(`${write(k)}-abc`), null);
});

test('The way in is behind the #, and whatever else is there is nobody’s name', () => {
  const room = newRoom(), url = farLink('https://belluh.com', '/kiss', { room, name: 'Sam', color: 'sky' }); assert.match(room, /^[a-z2-9]{20}$/); assert.notEqual(room, newRoom()); assert.equal(new URL(url).pathname + new URL(url).search, '/kiss');
  assert.deepEqual(farIn(new URL(url).hash), { room, name: 'Sam', color: 'sky' }); assert.deepEqual(farIn(`#far=${room}&n=http://x.co&c=<b>`), { room, name: '', color: null }); for (const h of ['', '#far=', '#far=../../x', `#k=k1`, `#far=${room}x`]) assert.equal(farIn(h), null, h);
});

test('Of a day with both, the real one hangs', () => {
  const h = (id: string, ms: number, far: number | null) => ({ id, day: '2026-12-27', at: 1, line: '', late: null, paid: 0, owner: 'a', far, closed: false, kiss: { ms } }) as any; assert.deepEqual([h('a', 60_000, 4), h('b', 2000, null), h('c', 9000, null)].sort(realFirst).map(x => x.id), ['c', 'b', 'a']);
});
