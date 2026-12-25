// Other Half (docs/other-half.md): what's sealed and how, what the server takes and refuses, what the two clocks say, and
// the eye itself, both builds of it, on a face.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { between, halfHash, halfIn, isId, newKey, ownWords, proofOf, seal, stamp, tidyFacts, unseal, TELL_MAX, type Half } from '../src/lib/half/half.ts';
import { CLIP, frameAt, LENGTH, loopAt, MEET } from '../src/lib/half/film.ts';
import { PAIRS, wrap } from '../src/lib/half/poster.ts';
import { phrases } from '../src/lib/phrases.ts';
import { nameFrom } from '../src/lib/invite.ts';
import { firstName, isPicture, isProof, isVote, isWho, jpegSize, newId, PICTURE, sha, toldFrom, verdict, voteFacts, whoAsks } from '../supabase/functions/_shared/halves.ts';
import { quickest } from '../supabase/functions/_shared/quickest.ts';
import half from '../src/i18n/ui/half.ts';
import deck from '../src/i18n/ui/deck.ts';

const HALF: Half = { v: 1, side: 'left', name: 'Maya', told: { n: 9 }, at: '2026-12-31T21:59:41', off: -480, ends: 0.98, top: 0.1, picture: new Blob([new Uint8Array(70_000).map((_, i) => i * 7)], { type: 'image/jpeg' }) };
const root = (f: string) => new URL(`../${f}`, import.meta.url);

test('A half is sealed on the phone: only the link opens it, and only as the side it is', async () => {
  const key = newKey(), other = newKey(), b = await seal(HALF, key); assert.notEqual(key, other); assert.match(key, /^[\w-]{22}$/);
  const back = await unseal(b, key, 'left'); assert.equal(back.name, 'Maya'); assert.deepEqual(back.told, { n: 9 }); assert.equal(back.at, HALF.at); assert.deepEqual(new Uint8Array(await back.picture.arrayBuffer()), new Uint8Array(await HALF.picture.arrayBuffer()));
  assert.ok(!Buffer.from(b).toString('latin1').includes('Maya'), 'nothing of it can be read on the way');
  await assert.rejects(unseal(b, other, 'left')); await assert.rejects(unseal(b, key, 'right'), 'hers can’t be passed off as his'); const torn = b.slice(); torn[900] ^= 1; await assert.rejects(unseal(torn, key, 'left'));
  assert.notDeepEqual(await seal(HALF, key), b, 'the same half twice doesn’t look the same');
});

test('The key is in the link after the #, and what the server is shown instead says nothing about it', async () => {
  const id = newId(12), key = newKey(); assert.deepEqual(halfIn(halfHash(id, key)), { id, key }); const proof = await proofOf(key); assert.ok(isProof(proof)); assert.ok(!proof.includes(key.slice(0, 8))); assert.equal(await proofOf(key), proof);
  for (const no of ['', '#', `#${id}`, `#${id}.short`, `#${id.toUpperCase()}.${key}`, `#../x.${key}`, '#access_token=abc']) assert.equal(halfIn(no), null, no);
  const ids = Array.from({ length: 500 }, () => newId(10)); assert.equal(new Set(ids).size, 500); assert.ok(ids.every(x => isVote(x) && !/[ilo01]/.test(x))); assert.equal(new Set(ids.join('')).size, 31); assert.ok(isId(id));
});

test('Whatever the other phone sealed is read as if a stranger wrote it', () => {
  const f = tidyFacts({ name: '<img src=x>', told: { own: `x\n\n${'y'.repeat(200)}` }, at: 'now', off: 5e9, ends: -3, top: 'a' });
  assert.equal(f.name, ''); assert.equal((f.told as { own: string }).own.length, TELL_MAX); assert.ok(!(f.told as { own: string }).own.includes('\n')); assert.equal(f.at, ''); assert.equal(f.off, 0); assert.equal(f.ends, 0.7); assert.equal(f.top, 0.1);
  assert.deepEqual(tidyFacts(null), { v: 1, name: '', told: null, at: '', off: 0, ends: 1, top: 0.1 }); assert.equal(tidyFacts({ told: { n: 999 } }).told, null); assert.equal(ownWords('  Hides \u0000 the   snacks. '), 'Hides the snacks.');
});

test('What the two clocks say: seconds apart, hours apart, another day, another year', () => {
  const la = { ...HALF }, tokyo = { ...HALF, at: '2027-01-01T14:59:43', off: 540 };
  assert.deepEqual(between(la, tokyo), { seconds: 2, hours: 17, days: true, years: true });
  assert.deepEqual(between(la, { ...HALF, at: '2026-12-31T21:59:44' }), { seconds: 3, hours: 0, days: false, years: false });
  assert.equal(between(la, { ...HALF, off: -450, at: '2026-12-31T22:29:41' })!.hours, 0.5, 'and half hours'); assert.equal(between(la, { ...HALF, at: '' }), null);
  assert.match(stamp(new Date(2026, 1, 3, 4, 5, 6)).at, /^2026-02-03T04:05:06$/);
});

test('The server takes a first name, a line and a picture of two halves, and nothing else', () => {
  // Two copies of one rule (the server can't reach into the app): they must agree
  for (const n of ['Maya', 'María José', '健', 'O’Neil', 'Jean-Luc', 'J.', '김민지', 'x'.repeat(25), 'a@b.co', 'Dan 2', 'belluh.com', '', '  Ana  ', '<b>', 'Zoë']) assert.equal(firstName(n), nameFrom(n), n);
  assert.deepEqual(toldFrom({ n: 3 }), { n: 3 }); assert.deepEqual(toldFrom({ own: ' Hides   it. ' }), { own: 'Hides it.' }); for (const ad of ['see www.x.com', 'http://x', 'Add @maya_x', 'call 5550100123', 'belluh.app now']) assert.equal(toldFrom({ own: ad }), null, ad); assert.deepEqual(toldFrom({ own: 'Eats 12 eggs. At 3.' }), { own: 'Eats 12 eggs. At 3.' });
  assert.equal(voteFacts({ names: ['Maya'] }), null); assert.equal(voteFacts(null), null); const v = voteFacts({ names: ['Maya', 'Dan'], told: [{ n: 1 }], pair: 99, ends: 4, top: NaN, lang: 'en-US', extra: 'x' })!; assert.deepEqual(v, { names: ['Maya', 'Dan'], told: [{ n: 1 }, null], pair: 0, ends: 1, top: 0.1, lang: 'en-US' });
  const jpg = readFileSync(root('tests/e2e/half-both.jpg')); assert.deepEqual(jpegSize(jpg), { w: 576, h: 464 }); assert.ok(isPicture(jpg)); assert.ok(!isPicture(readFileSync(root('tests/e2e/half-her.jpg'))), 'an ordinary photo isn’t one'); assert.ok(!isPicture(new Uint8Array(PICTURE.max + 1))); assert.equal(jpegSize(Buffer.from('GIF89a')), null); assert.equal(jpegSize(jpg.subarray(0, 40)), null);
  assert.ok(isWho('a'.repeat(24)) && !isWho('g'.repeat(24)));
});

test('Only a plain yes puts a picture up', () => {
  assert.equal(verdict({ up: true, why: 'fine' }), 'up'); assert.equal(verdict({ up: true, why: 'young' }), 'no', 'a yes with a reason against it is a no'); assert.equal(verdict({ up: false, why: 'fine' }), 'no'); for (const no of [null, {}, { up: 'yes' }, 'up']) assert.equal(verdict(no), null);
});

test('An address is a hash that nobody else can work out, and another one tomorrow', async () => {
  const a = await whoAsks('203.0.113.7', 'key', '2026-12-24'); assert.match(a, /^[0-9a-f]{24}$/); assert.equal(a, await whoAsks('203.0.113.7', 'key', '2026-12-24')); assert.notEqual(a, await whoAsks('203.0.113.7', 'key', '2026-12-25')); assert.notEqual(a, await whoAsks('203.0.113.7', 'other', '2026-12-24')); assert.match(await sha('x'), /^[0-9a-f]{64}$/);
});

test('The two halves come in, touch, and stay', () => {
  assert.equal(frameAt(0).apart, 1); let was = 1; for (let t = 0; t < MEET; t += 0.02) { const { apart, said } = frameAt(t); assert.ok(apart <= was && apart >= 0); assert.equal(said, 0, 'nothing is said before they meet'); was = apart; }
  assert.ok(frameAt(MEET).apart < 0.001); assert.ok(frameAt(MEET + 0.08).apart < 0.03); assert.ok(frameAt(LENGTH).apart < 0.001); assert.equal(frameAt(LENGTH).said, 1);
  // The clip begins and ends on the finished picture, so it plays round and round
  assert.deepEqual(loopAt(0), { apart: 0, said: 1 }); assert.ok(loopAt(CLIP).apart < 0.001 && loopAt(CLIP).said === 1); let wide = 0, jump = 0; for (let t = 0; t < CLIP; t += 1 / 30) { wide = Math.max(wide, loopAt(t).apart); jump = Math.max(jump, Math.abs(loopAt(t + 1 / 30).apart - loopAt(t).apart)); } assert.ok(wide > 0.99 && jump < 0.3, `${wide} ${jump}`); assert.ok(PAIRS.length >= 5 && PAIRS.every(p => p.every(c => /^#[0-9a-f]{6}$/.test(c))));
});

test('What’s told means the same thing to both of them, and the lines from home fit on the picture', () => {
  for (const [l, t] of Object.entries(half as unknown as Record<string, { tells?: string[]; local?: string[] }>)) { assert.equal((t.tells ?? half.en.tells).length, 16, l); for (const x of t.local ?? []) assert.equal(ownWords(x), x, `${l}: ${x}`); assert.ok(!t.local || t.local.length === 4, l); }
  for (const t of Object.values(deck as unknown as Record<string, { halfTitle?: string[] }>)) if (t.halfTitle) assert.equal(t.halfTitle.length, 2);
});

// ---- The eye (native/half) ----
/** An 8-bit grey PNG with plain rows, which is all this fixture is */
function grey(file: string): { w: number; h: number; rgba: Uint8Array } {
  const b = readFileSync(root(file)), w = b.readUInt32BE(16), h = b.readUInt32BE(20), n = b.readUInt32BE(33), raw = inflateSync(b.subarray(41, 41 + n)), rgba = new Uint8Array(w * h * 4);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const v = raw[y * (w + 1) + 1 + x]; rgba[i] = rgba[i + 1] = rgba[i + 2] = v; rgba[i + 3] = 255; } return { w, h, rgba };
}
test('The eye finds a face, stands it on the sheet and leaves the rest out, in both of its builds', async () => {
  const net = readFileSync(root('public/half/half.bin')), face = grey('tests/fixtures-half-face.png'), sheets: Uint8Array[] = [];
  for (const build of ['half.wasm', 'half-plain.wasm']) {
    const x = (await WebAssembly.instantiate(readFileSync(root(`public/half/${build}`)), {})).instance.exports as any, W = 310, H = Math.floor(W * 75 / 62), at = x.room(net.length); new Uint8Array(x.memory.buffer, at, net.length).set(net); assert.equal(x.wake(at), 1, build);
    const put = (rgba: Uint8Array, w: number, h: number) => { const p = x.photo(w, h); new Uint8Array(x.memory.buffer, p, rgba.length).set(rgba); };
    put(new Uint8Array(face.rgba.length).fill(120), face.w, face.h); assert.equal(x.find(), 0, 'a wall isn’t a face');
    put(face.rgba, face.w, face.h); assert.equal(x.find(), 1, build); assert.ok(x.face(0) > 0.9);
    const p = x.cut(W, 0), sheet = new Uint8Array(x.memory.buffer, p, W * H * 2).slice(), [sure, turned, , light] = new Float32Array(x.memory.buffer, x.said(), 6); assert.ok(sure > 0.9 && Math.abs(turned) < 0.2 && light > 0.2, `${sure} ${turned} ${light}`);
    // Her nose is on the line and solid; the corners above her aren't her
    const solid = (sx: number, sy: number) => sheet[W * H + Math.round(sy * H) * W + Math.round(sx * W)]; assert.ok(solid(0.5, 0.5) > 250); assert.ok(solid(0.42, 0.43) > 250 && solid(0.58, 0.43) > 250); assert.ok(solid(0.02, 0.03) < 5 && solid(0.98, 0.03) < 5); sheets.push(sheet);
  }
  let off = 0; for (let i = 0; i < sheets[0].length; i++) off = Math.max(off, Math.abs(sheets[0][i] - sheets[1][i])); assert.ok(off <= 6, `the two builds see the same (${off})`);
});

test('a line of Japanese or Chinese never ends inside a word, on the card or in the picture', () => {
  const c = { font: '', measureText: (s: string) => ({ width: [...s].length * 40 }) } as any;
  assert.deepEqual(wrap(c, '最後のひと口を、とっておいてくれる。', 360), ['最後のひと口を、', 'とっておいて', 'くれる。']);
  assert.deepEqual(wrap(c, '看电影十分钟就睡着。', 240), ['看电影十分钟', '就睡着。']);
  assert.deepEqual(wrap(c, 'Falls asleep ten minutes into every movie.', 800), ['Falls asleep ten', 'minutes into every', 'movie.']);
  for (const l of ['ja', 'zh'] as const) for (const t of [...half[l]!.tells!, ...half[l]!.local!]) {
    assert.equal(phrases(t).join(''), t); assert.ok(phrases(t).every(x => !/^[、。，！？」”]/.test(x) && x.length <= 11), phrases(t).join('|'));
  }
});

test('Somebody is waiting for a yes: a slow model is overtaken, a broken one skipped, and everybody is asked once more', async () => {
  const says = (v: string | null, ms: number, seen: string[] = [], name = '') => async (signal: AbortSignal) => { seen.push(name); await new Promise((ok, no) => { const t = setTimeout(ok, ms); signal.addEventListener('abort', () => { clearTimeout(t); no(new Error('stopped')); }); }); if (v === 'throws') throw new Error('down'); return v; };
  const fast = { hedge: 30, patience: 400, rest: 5 };
  let seen: string[] = []; assert.equal(await quickest([says('a', 5, seen, 'a'), says('b', 5, seen, 'b')], fast), 'a'); assert.deepEqual(seen, ['a'], 'the second is only asked when the first is slow');
  let t = Date.now(); assert.equal(await quickest([says('a', 300), says('b', 10)], fast), 'b'); assert.ok(Date.now() - t < 200, 'a slow one is overtaken');
  t = Date.now(); assert.equal(await quickest([says('throws', 1), says('b', 5)], { ...fast, hedge: 10_000 }), 'b'); assert.ok(Date.now() - t < 200, 'one that’s down isn’t waited for');
  seen = []; assert.equal(await quickest([says(null, 1, seen, 'a'), says('throws', 1, seen, 'b')], fast), null); assert.deepEqual(seen, ['a', 'b', 'a', 'b'], 'everybody twice, and then it says so');
  t = Date.now(); assert.equal(await quickest([says('a', 5000), says('b', 5000)], { ...fast, patience: 60 }), null); assert.ok(Date.now() - t < 400, 'nobody is waited for forever');
});
