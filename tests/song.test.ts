// What a kiss sounds like (docs/kiss-song.md): the same line is the same music everywhere, everybody comes in at six seconds, and a month of them is one song
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { read, write, type Kiss } from '../src/lib/kiss/kiss.ts';
import { seedOf, toneOf } from '../src/lib/kiss/print.ts';
import { BEAT, CHORD, chordOf, chordsIn, clipOf, LONG, minutes, nextOf, PARTS, partAt, roundAt, scoreFor, scoreOf, SIX, songsOf, stageAt, tuneFrom, tuneOf, WHOLE, whereIn, wholeOf, type Note, type Sung } from '../src/lib/kiss/song.ts';
import { pulseAt, tonesAt } from '../src/lib/kiss/light.ts';
import { kissIn, kissLink } from '../src/lib/kiss/link.ts';
import { BANK } from '../src/lib/kiss/bank.ts';
import { contrast } from '../src/lib/colors.ts';
import { roomOf } from '../src/lib/draw/day.ts';
import { HOMES } from '../src/i18n/place.ts';
import kissUi from '../src/i18n/ui/kiss.ts';

const dice = (a: number) => () => { a = (a * 48271) % 2147483647; return a / 2147483647; };
const some = (n: number): Kiss => { const r = dice(n * 7919 + 13), ms = 700 + Math.floor(r() ** 2 * 40_000), s = Math.ceil(ms / 1000), nine = () => Math.floor(r() * 10), at = () => Math.floor(r() * 17) - 8; return { ms, act: 'kiss', first: r() < .5 ? 0 : 1, wait: Math.floor(r() * 90) * 100, let: r() < .4 ? 0 : r() < .7 ? 1 : null, at: [[at(), at()], [at(), at()]], shake: [Array.from({ length: s }, nine), Array.from({ length: s }, nine)] }; };
const K = (ms: number, x: Partial<Kiss> = {}): Kiss => ({ ms, act: 'kiss', first: 0, wait: 800, let: 1, at: [[1, -2], [0, 3]], shake: [Array(Math.ceil(ms / 1000)).fill(2), Array(Math.ceil(ms / 1000)).fill(4)], ...x });
const PLACES = [null, ...HOMES], by = (notes: Note[], i: string) => notes.filter(n => n.i === i), sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

test('What’s kept of it is enough to play it again, to the last note, on any phone', () => {
  for (let n = 0; n < 60; n++) { const k = some(n), back = read(write(k))!, place = PLACES[n % PLACES.length], T = tuneOf(k, place); assert.deepEqual(tuneOf(back, place), T); assert.deepEqual(scoreOf(back, T, n % 50), scoreOf(k, T, n % 50)); assert.deepEqual(tuneFrom(T.seed, T.place), T, 'and a link only needs the seed and the place'); }
});
test('Two kisses don’t make the same song', () => {
  const tunes = new Set(Array.from({ length: 400 }, (_, n) => { const { key, verse, chorus } = tuneOf(some(n), 'US'); return JSON.stringify([key, verse, chorus]); })); assert.ok(tunes.size >= 398, `${tunes.size} of 400`);
  const k = some(3); assert.notDeepEqual(tuneOf(k, 'US').verse, tuneOf({ ...k, wait: k.wait + 100 }, 'US').verse, 'a tenth of a second is enough');
});
test('At six seconds everybody comes in, and nobody has before', () => {
  assert.equal(SIX * CHORD, 6); for (const place of PLACES) for (const from of [0, 5, 33]) {
    const k = K(12_000), { notes } = scoreOf(k, tuneOf(k, place), from), first = (i: string) => Math.min(...by(notes, i).map(n => n.t)); for (const i of ['kick', 'clap', 'sub']) assert.ok(first(i) >= 6 - .02 && first(i) < 9, `${place} ${i} at ${first(i)}`); assert.ok(by(notes, 'p').some(n => n.t < .1), 'and the piano is there from the first moment');
    const loud = (a: number, b: number) => sum(notes.filter(n => n.t >= a && n.t < b).map(n => n.v * n.v)); assert.ok(loud(6, 9) > 2 * loud(0, 3), `${place}: ${loud(0, 3).toFixed(1)} then ${loud(6, 9).toFixed(1)}`);
  }
});
test('It lasts as long as they do: nothing new after they’ve let go but the chord that’s left in the room', () => {
  for (let n = 0; n < 40; n++) { const k = some(n), secs = k.ms / 1000, T = tuneOf(k, 'FR'), { notes, secs: all } = scoreOf(k, T, n), late = notes.filter(x => x.t > secs - .02); assert.ok(late.every(x => x.t < secs + .7 && ['p', 'h', 'g', 'c', 'o', 'v'].includes(x.i)), JSON.stringify(late.find(x => x.t >= secs + .7))); assert.ok(all > secs && all < secs + 4); for (const x of notes) if (x.t < secs - .02) assert.ok(x.t + x.d <= secs + .07, 'and whatever was being held stops with them'); }
});
test('A thumb that can’t keep still plays more', () => {
  const T = tuneOf(K(9000), 'US'), n = (l: number, r: number) => scoreOf(K(9000, { shake: [Array(9).fill(l), Array(9).fill(r)] }), T, 0).notes.length; assert.ok(n(9, 1) > n(1, 1)); assert.ok(n(1, 9) > n(1, 1)); assert.ok(n(9, 9) > n(9, 1));
  // The tune is played from the seconds that have already been, so it's the same live as afterwards
  const calm = K(9000), late = K(9000, { shake: [calm.shake[0], [...calm.shake[1].slice(0, 5), 9, 9, 9, 9]] }); for (let i = 0; i < 4; i++) assert.deepEqual(chordOf(T, late, i, 0), chordOf(T, calm, i, 0));
});
test('Every note can be played: there’s a recording near it, loud enough and not too loud, and in the time it’s given', () => {
  for (const [n, place] of PLACES.entries()) { const k = some(n + 5), { notes } = scoreOf({ ...k, ms: 26_000, shake: [Array(26).fill(8), Array(26).fill(9)] }, tuneOf(k, place), n);
    for (const x of notes) { assert.ok(x.t >= -.001 && x.d > 0 && x.v > 0 && x.v <= 1.3, JSON.stringify(x)); if (x.i === 'sub' || x.i === 'heart') continue; const have = Object.entries(BANK).filter(([name, b]) => (b[3] === undefined ? name === x.i : name.replace(/\d+$/, '') === x.i)); assert.ok(have.length, x.i); if (have[0][1][3] !== undefined) { const off = Math.min(...have.map(([, b]) => Math.abs(b[3]! - x.m))); assert.ok(off < 9.5, `${x.i} ${x.m} is ${off} away, in ${place}`); } } }
});
test('What’s fetched before anybody can hear anything is small', () => { const kb = (n: number) => statSync(new URL(`../public/sounds/kiss-${n}.mp3`, import.meta.url)).size / 1024; assert.ok(kb(1) < 260, `${kb(1)} KB`); assert.ok(kb(2) < 760, `${kb(2)} KB`); });

test('A month of kisses is one song, and the next one begins after it', () => {
  const day = 86_400_000, all: Sung[] = Array.from({ length: 70 }, (_, i) => ({ kiss: some(i + 1), at: 1_800_000_000_000 + i * day, place: 'JP', id: String(i) })).map(s => ({ ...s, kiss: { ...s.kiss, ms: 6000 + (s.kiss.ms % 3000) } })), songs = songsOf([...all].reverse());
  assert.equal(LONG * CHORD, 204, 'three minutes and twenty-four seconds'); assert.equal(kissUi.en.more.length, PARTS.length, 'there’s a line for each part'); assert.equal(sum(songs.map(s => s.sung.length)), 70, 'every kiss is in one'); assert.deepEqual(songs.flatMap(s => s.sung.map(x => x.id)), all.map(x => x.id), 'in the order they happened, whichever way they came');
  for (const [i, s] of songs.entries()) { assert.equal(s.n, i + 1); assert.equal(s.done, i < songs.length - 1 || s.chords >= LONG); if (s.done) assert.ok(s.sung.length >= 24 && s.sung.length <= 34, `${s.sung.length} kisses`); assert.deepEqual(s.tune, tuneOf(s.sung[0].kiss, 'JP'), 'the first one says how it goes'); }
  const w = whereIn(all.slice(0, 4)); assert.equal(w.n, 1); assert.equal(w.from, sum(all.slice(0, 4).map(s => chordsIn(s.kiss.ms)))); const full = songsOf([{ kiss: K(LONG * CHORD * 1000), at: 1 }]); assert.ok(full[0].done); assert.equal(whereIn(full[0].sung).n, 2); assert.equal(whereIn([]).from, 0);
  assert.deepEqual(scoreFor(songsOf(all.slice(0, 4)), 'US').tune(some(9)), tuneOf(all[0].kiss, 'JP'), 'the next one goes on in it'); assert.deepEqual(scoreFor(full, 'US').tune(some(9)), tuneOf(some(9), 'US'), 'and after a finished one it’s a new one'); assert.equal(scoreFor(full, 'US').from, 0);
});
test('It always knows what comes next, and that’s never something they have already', () => {
  const order = PARTS; let at = 0; for (let c = 0; c < LONG; c++) { const x = nextOf(c)!; assert.ok(x.secs >= CHORD, `${c}: ${x.secs}`); assert.ok(order.indexOf(x.part) >= at, `${c}: ${x.part}`); at = order.indexOf(x.part); if (x.part !== 'end') { const p = partAt(c + x.secs / CHORD); assert.equal(p.part, x.part); assert.ok(p.first); } else assert.equal(c + x.secs / CHORD, LONG, 'and finished is finished'); }
  assert.equal(at, order.length - 1); assert.equal(nextOf(LONG), null); assert.equal(minutes(74), '1:14'); assert.equal(minutes(8.4), '0:08'); assert.equal(minutes(LONG * CHORD), '3:24'); assert.equal(chordsIn(600), 1, 'however short, it’s in there');
});
test('The whole song is all of them in a row, with nobody left out and nothing between', () => {
  const all: Sung[] = Array.from({ length: 34 }, (_, i) => ({ kiss: K(6000), at: i })), [s] = songsOf(all, 'BR'), { notes, secs, marks } = wholeOf(s); assert.equal(marks.length, 34); marks.forEach((m, i) => { assert.equal(m.t, i * 6); assert.equal(m.secs, 6); }); assert.ok(secs > 204 && secs < 209); assert.ok(notes.every(n => n.t < 206));
  const dense = (a: number, b: number) => notes.filter(n => n.t >= a && n.t < b).length / (b - a); assert.ok(dense(48, 72) > dense(0, 12) * 2, 'the chorus is full'); assert.ok(dense(132, 150) < dense(108, 130), 'the quiet part isn’t'); assert.equal(by(notes.filter(n => n.t < 48), 'kick').length, 0);
});
test('A film of it is never longer than twenty seconds, and shows all of it', () => {
  for (const ms of [900, 6400, 16_400, 17_000, 61_000, 600_000]) { const k = K(ms), c = clipOf(k, tuneOf(k, 'IT'), 3); assert.ok(c.run <= WHOLE, `${ms}`); assert.ok(Math.max(...c.notes.map(n => n.t)) < WHOLE + 1.5); let was = -1; for (let s = 0; s <= c.run + 1e-9; s += .05) { const x = c.at(s); assert.ok(x >= was - 1e-9); was = x; } assert.ok(Math.abs(c.at(c.run) - Math.min(ms / 1000, c.at(c.run))) < 1e-6); assert.ok(c.at(c.run) > ms / 1000 - .06, `${ms}: it ends at the end, ${c.at(c.run)}`); }
});
test('The light keeps their two colors for six seconds and is never a flicker', () => {
  const own = [toneOf(roomOf(null, true).frame), toneOf(roomOf(null, false).frame)] as const; for (const seed of [1, 77, 123_456]) { let last = 0, was = tonesAt(.01, own, seed); for (let t = 0; t < 60; t += .01) { const x = tonesAt(t, own, seed); if (t < 5.99) assert.deepEqual(x, own); assert.notEqual(x[0].ground, x[1].ground); if (x[0].ground !== was[0].ground || x[1].ground !== was[1].ground) { assert.ok(t - last > BEAT - .02, `${t}`); last = t; was = x; } for (const a of x) for (const b of x) assert.ok(contrast(a.ink, b.ground) > 2, `${a.ink} on ${b.ground}`); assert.ok(contrast('#0f172a', x[0].ground) > 6.5 && contrast('#0f172a', x[1].ground) > 6.5); assert.ok(pulseAt(t) >= 0 && pulseAt(t) < 2.7); } assert.ok(last > 40, 'and it does change'); }
  assert.equal(stageAt(3), 'build'); assert.equal(stageAt(4), 'full');
});
test('A kiss in a link is all there, behind the part no server sees', () => {
  const k = some(12), T = tuneOf(k, 'KR'), url = kissLink('https://belluh.com', '/ko/kiss', { line: write(k), tune: T, from: 47, names: ['지우', '민준'] }), [path, hash] = url.split('#'); assert.equal(path, 'https://belluh.com/ko/kiss'); assert.ok(url.length < 420, `${url.length}`);
  const x = kissIn(`#${hash}`)!; assert.deepEqual(x.kiss, k); assert.deepEqual(x.tune, T); assert.equal(x.from, 47); assert.deepEqual(x.names, ['지우', '민준']); assert.equal(kissIn(kissLink('', '', { line: write(k), tune: T, from: 0 }).slice(0))!.names, null);
});
test('Whatever else is in a link, it’s only the page', () => {
  const line = write(some(4)), ok = `k=${line}&s=zz9`; assert.ok(kissIn(`#${ok}`)); for (const bad of ['', '#', '#tonight', `#s=zz9`, `#k=${line}`, `#k=${line}&s=`, `#k=${line}&s=ZZ`, `#k=${line}&s=12345678`, `#k=${line}<b>&s=zz9`, `#k=k1-1-1&s=zz9`, `#${ok}&f=-4`, `#${ok}&f=1e9`, `#${ok}&f=999999`]) assert.equal(kissIn(bad), null, bad);
  const odd = kissIn(`#${ok}&p=../x&a=${encodeURIComponent('<img src=x onerror=1>')}&b=Dan`)!; assert.equal(odd.tune.place, null); assert.ok(!JSON.stringify(odd.names ?? '').includes('<'), JSON.stringify(odd.names)); assert.equal(kissIn(`#${ok}&a=Maya`)!.names, null, 'one name isn’t two');
});
test('Every place has a way its songs go, and the server keeps where it was the way the app says it', () => {
  for (const p of HOMES) { const [round, groove] = roundAt(p); assert.ok(round && groove, p); } assert.deepEqual(roundAt('XX'), roundAt(null)); assert.ok(new Set(HOMES.map(p => roundAt(p).join())).size >= 8, 'and not all the same one');
  const sql = readFileSync(new URL('../supabase/migrations/20261230010000_song.sql', import.meta.url), 'utf8'); assert.match(sql, /\^\[A-Z\]\{2\}\$/);
});
