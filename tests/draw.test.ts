// Draw me and the museum (docs/draw-me.md): what fits in a link and what a stranger could put in one, what's true about a drawing, which one is drawn
// on which day, what hangs where on the wall, and that every language has all of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INKS, NOTES, PAPER, RULES, factsOf, noteOf, pack, timeFor, unpack, type Drawing, type Line, type Rule } from '../src/lib/draw/ink.ts';
import { PRICES, QUOTE, hashIn, hashOf, madeUpId, newKey, open, priceFrom, quoteFrom, seal, workFrom, workOut, type Work } from '../src/lib/draw/work.ts';
import { PROMPTS, baysOf, commissionOf, drawDayFrom, roomOf, rowFrom, type Row } from '../src/lib/draw/day.ts';
import { inView, roomAt, walkOf, type Hung } from '../src/lib/draw/walk.ts';
import { roomsOf } from '../src/lib/draw/who.ts';
import { nextLook } from '../src/lib/draw/api.ts';
import * as samples from '../src/lib/draw/samples.ts';
import { contrast } from '../src/lib/colors.ts';
import { deckOf } from '../src/lib/deck.ts';
import { DRAW_WORDS, drawWords } from '../supabase/functions/_shared/drawwords.ts';
import { isDraw, isOwn, isSealed, LIMITS } from '../supabase/functions/_shared/draws.ts';
import { pickUi } from '../src/i18n/ui.ts';
import words from '../src/i18n/ui/draw.ts';
import front from '../src/i18n/ui/drawFront.ts';

const line = (ink: number, from: [number, number], to: [number, number], t0: number, t1: number, n = 20): Line => ({ ink, pts: Array.from({ length: n }, (_, i) => [from[0] + (to[0] - from[0]) * i / (n - 1), from[1] + (to[1] - from[1]) * i / (n - 1), t0 + (t1 - t0) * i / (n - 1)] as [number, number, number]) });
const drawing = (lines: Line[], rule: Rule = 'plain'): Drawing => ({ rule, lines }), some = drawing([line(0, [200, 200], [800, 1000], 0, 2000), line(1, [300, 500], [420, 520], 2400, 2800), line(4, [600, 500], [720, 530], 3200, 3600)]);
const LANGS = [['en', 'US'], ['ja', 'JP'], ['ko', 'KR'], ['zh', 'CN'], ['fr', 'FR'], ['it', 'IT'], ['de', 'DE'], ['es', 'ES'], ['es', 'MX'], ['pt', 'BR'], ['pt', 'PT']] as const, slots = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join();

test('a drawing goes into a link and comes back the same', () => {
  const back = unpack(pack(some))!; assert.equal(back.lines.length, 3); assert.deepEqual(back.lines.map(l => l.ink), [0, 1, 4]);
  for (const [i, l] of some.lines.entries()) { const a = l.pts[0], b = back.lines[i].pts[0], c = l.pts[l.pts.length - 1], d = back.lines[i].pts[back.lines[i].pts.length - 1]; assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.5 && Math.hypot(c[0] - d[0], c[1] - d[1]) < 1.5); assert.ok(Math.abs(c[2] - d[2]) <= 12); }
  for (const r of RULES) assert.equal(unpack(pack(drawing(some.lines, r)))!.rule, r);
  // Ten seconds of scribbling, the most a hand can do, still fits
  const wild = drawing(Array.from({ length: 40 }, (_, k) => ({ ink: k % 5, pts: Array.from({ length: 60 }, (_, i) => [500 + 480 * Math.sin(i * 1.7 + k), 600 + 580 * Math.cos(i * 1.3 + k), k * 250 + i * 4] as [number, number, number]) }))); const s = pack(wild); assert.ok(s.length <= 9000, String(s.length)); assert.equal(unpack(s)!.lines.length, 40);
});
test('what a stranger puts in a link is either a drawing or nothing', () => {
  for (const x of [null, undefined, 1, {}, '', 'abc', 'AAAAAAAA', '!!!!!!!!', 'A'.repeat(9001), 'gone00']) assert.equal(unpack(x), null); const good = pack(some);
  for (let i = 0; i < 400; i++) { const at = (i * 37) % good.length, bent = good.slice(0, at) + 'AQZ_9'[i % 5] + good.slice(at + 1), d = unpack(bent); if (d) for (const l of d.lines) { assert.ok(l.ink >= 0 && l.ink < INKS.length && l.pts.length > 0); for (const [x, y, t] of l.pts) assert.ok(x >= -60 && x <= PAPER.w + 60 && y >= -60 && y <= PAPER.h + 60 && t >= 0 && t <= timeFor(d.rule) + 400); } }
  for (let i = 1; i < good.length; i += 7) unpack(good.slice(0, i));   // cut short anywhere, it never throws
});
test('the plaque says something true, the same on both phones, and in bounds', () => {
  const f = factsOf(some); assert.equal(f.lines, 3); assert.equal(f.colors, 3); assert.ok(f.spare > 6000 && !f.cut); assert.deepEqual(noteOf(some, { tries: 1, hour: 20 }), noteOf(unpack(pack(some))!, { tries: 1, hour: 20 }));
  const said = new Set<string>(), many: [Drawing, { tries?: number; hour?: number }][] = [[some, { tries: 5 }], [some, { hour: 3 }], [drawing([some.lines[0]]), {}], [drawing(some.lines, 'dark'), {}], [drawing(some.lines, 'five'), {}], [drawing([line(0, [450, 550], [560, 640], 0, 900), line(0, [460, 560], [470, 640], 1000, 1500)]), {}], [drawing(Array.from({ length: 24 }, (_, i) => line(i % 5, [100 + i * 30, 200], [140 + i * 30, 1100], i * 400, i * 400 + 300))), {}]];
  for (const [d, x] of many) for (let k = 0; k < 12; k++) { const moved = drawing(d.lines.map(l => ({ ...l, pts: l.pts.map(([a, b, t]) => [a + k * 3, b, t] as [number, number, number]) })), d.rule), s = noteOf(moved, x); said.add(s.id); assert.ok(NOTES.includes(s.id)); if (s.id === 'tries') assert.ok((s.n.n ?? 0) > 2); if (s.id === 'night') assert.equal(s.n.n, 3); if (s.id === 'tiny') assert.ok(s.n.p! >= 1 && s.n.p! < 15); for (const v of Object.values(s.n)) assert.ok(Number.isFinite(v) && v! >= 0); }
  assert.ok(said.size >= 6, [...said].join());
});
test('the two on the front page say what’s true of them', () => {
  const [a, b] = [unpack(samples.maya)!, unpack(samples.dan)!], HANGS = [{ s: 10, n: 17 }, { s: 8, n: 5 }];   // src/components/draw/Hanging.tsx
  const x = noteOf(a), y = noteOf(b); assert.equal(x.id, 'turns'); assert.equal(x.n.n, HANGS[0].n); assert.equal(y.id, 'rounds'); assert.equal(y.n.n, HANGS[1].n); assert.deepEqual([a, b].map(d => Math.round(factsOf(d).used / 1000)), HANGS.map(h => h.s));
  for (const [l, c] of LANGS) { const W = pickUi(words, l, c), F = pickUi(front, l, c); assert.equal(F.notes[0], W.notes.turns, l); assert.equal(F.notes[1], W.notes.rounds, l); assert.equal(F.sold, W.soldFor[2], l); assert.equal(F.by, W.by); assert.equal(F.how, W.medium); }
});
test('what somebody says is short, on one line, and never an address', () => {
  assert.equal(quoteFrom('  “I’m not   lost”\n '), 'I’m not lost'); assert.equal(quoteFrom('see https://x.io'), ''); assert.equal(quoteFrom('go to belluh.com now'), ''); assert.equal(quoteFrom('@somebody hi'), ''); assert.equal(quoteFrom('call 4155550123'), ''); assert.equal([...quoteFrom('あ'.repeat(200))].length, QUOTE); assert.equal(quoteFrom(12), ''); assert.equal(quoteFrom('「あと5分」'), 'あと5分');
  const w: Work = { drawing: some, quote: 'One more', muse: 'Maya', artist: 'Dan', tries: 2, hour: 21 }, back = workFrom(workOut(w))!; assert.equal(back.muse, 'Maya'); assert.equal(back.quote, 'One more'); assert.equal(back.tries, 2);
  assert.equal(workFrom({ ...workOut(w), m: 'https://evil.example' }), null); assert.equal(workFrom({ ...workOut(w), i: 'nope' }), null); assert.equal(workFrom({ ...workOut(w), n: 9999, h: 99 })!.tries, 1); assert.equal(workFrom({ ...workOut(w), n: 9999, h: 99 })!.hour, 12); assert.equal(priceFrom(PRICES), null); assert.equal(priceFrom(0), 0); assert.equal(priceFrom('1'), null);
});
test('sealed: only the link opens it, and one thing can’t be passed off as another', async () => {
  const key = newKey(), s = await seal({ p: 3 }, key, 'paid'); assert.ok(isSealed(s, 'paid')); assert.deepEqual(await open(s, key, 'paid'), { p: 3 }); assert.equal(await open(s, key, 'work'), null); assert.equal(await open(s, newKey(), 'paid'), null); assert.equal(await open(null, key, 'paid'), null);
  const token = await seal({ t: 'abcdefghijklmnopqrstuvwx' }, key, 'invite'); assert.ok(isSealed(token, 'paid'), String(token.length)); const id = madeUpId(); assert.ok(isDraw(id)); assert.deepEqual(hashIn(hashOf(id, key)), { id, key }); assert.equal(hashIn('#nothing'), null);
  assert.ok(!isDraw('ABC') && !isOwn('short') && !isSealed('x'.repeat(39), 'card') && !isSealed('a b'.repeat(40), 'card')); for (const [n, minutes] of Object.values(LIMITS)) assert.ok(n >= 30 && minutes <= 10);
});
test('every title comes round once before any comes again, and nobody’s first has a catch', () => {
  assert.deepEqual(commissionOf('2026-12-25', false), { prompt: 0, rule: 'plain' }); const days = Array.from({ length: 78 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i, 12)).toISOString().slice(0, 10)), all = days.map(d => commissionOf(d, true));
  assert.equal(new Set(all.slice(0, PROMPTS - 1).map(x => x.prompt)).size, PROMPTS - 1); assert.ok(all.every(x => x.prompt >= 1 && x.prompt < PROMPTS && RULES.includes(x.rule))); assert.deepEqual(all[3], commissionOf(days[3], true));
  const catches = all.filter(x => x.rule !== 'plain').length; assert.ok(catches > 20 && catches < 40, String(catches)); assert.deepEqual(new Set(all.map(x => x.rule)), new Set(RULES));
});
test('a day from the database: whose is whose, and nothing of theirs before it may be seen', () => {
  const ink = pack(some), raw = { mine: { day: '2026-12-25', slot: 'day', ink, prompt: 5, quote: 'Hey', tries: 1, hour: 9, price: null, at: 'x' }, played: true, theirs: null, prompt: 5, any: true, run: 3 }, d = drawDayFrom(raw, 'Maya', 'Dan')!;
  assert.equal(d.mine!.work.muse, 'Dan'); assert.equal(d.mine!.work.artist, 'Maya'); assert.equal(d.theirs, null); assert.ok(d.played); assert.equal(d.run, 3); assert.equal(drawDayFrom(null, 'a', 'b'), null);
  const kept = rowFrom({ day: '2026-12-20', slot: 'abcdefghjkmn-me', ink, artist: 'Dan' }, true, 'Maya', 'Dan')!; assert.ok(kept.ofMe && kept.mine && kept.link === 'abcdefghjkmn'); assert.equal(rowFrom({ day: 'soon', slot: 'day', ink }, true, 'a', 'b'), null); assert.equal(rowFrom({ day: '2026-12-20', slot: 'day', ink: 'gone00' }, true, 'a', 'b'), null);
});
const row = (day: string, ofMe: boolean, x: Partial<Row> = {}): Row => ({ day, slot: 'day', mine: !ofMe, ofMe, link: null, pair: false, prompt: 3, price: null, at: day, work: { drawing: some, quote: '', muse: 'a', artist: 'b', tries: 1, hour: 1 }, ...x });
test('the wall: a pair a day, an empty frame where somebody didn’t come, and a pair from a link only once', () => {
  const bays = baysOf([row('2026-12-20', true), row('2026-12-20', false), row('2026-12-19', false), row('2026-12-18', false, { pair: true }), row('2026-12-24', false), row('2026-12-17', true, { link: 'x', slot: 'x-me' }), row('2026-12-17', true, { link: 'x', slot: 'x', mine: false }), row('2026-12-17', false, { link: 'x', slot: 'x' })], '2026-12-25');
  assert.deepEqual(bays.map(b => b.day), ['2026-12-24', '2026-12-20', '2026-12-19', '2026-12-18', '2026-12-17']); const at = (d: string) => bays.find(b => b.day === d)!;
  assert.equal(at('2026-12-20').works.length, 2); assert.ok(at('2026-12-20').works[0].ofMe); assert.equal(at('2026-12-19').missed, 'them'); assert.equal(at('2026-12-18').missed, null, 'taken down isn’t missed'); assert.equal(at('2026-12-24').missed, null, 'they still may'); assert.equal(at('2026-12-17').works.length, 2);
});
test('along the wall: everything has a place, nothing lies over anything, and only what’s in view is drawn', () => {
  const rows = Array.from({ length: 90 }, (_, i) => { const d = new Date(Date.UTC(2026, 11, 24 - i, 12)).toISOString().slice(0, 10); return [row(d, true), row(d, false)]; }).flat(), hung: Hung[] = [{ id: 'p', day: '2026-12-20', text: '', photo: 'x', who: 'a', at: 2 }, { id: 'l', day: '2026-12-20', text: 'hello', photo: null, who: 'b', at: 1 }, { id: 'old', day: '2025-01-02', text: 'first', photo: null, who: 'b', at: 0 }];
  const { stops, wide } = walkOf(rows, hung, '2026-12-25', 234, 500, true); for (let i = 1; i < stops.length; i++) assert.ok(stops[i].x >= stops[i - 1].x + stops[i - 1].w, `${stops[i].key} over ${stops[i - 1].key}`); assert.ok(stops[0].x >= 500 && wide >= stops[stops.length - 1].x + stops[stops.length - 1].w);
  assert.equal(new Set(stops.map(s => s.key)).size, stops.length); assert.deepEqual(stops.filter(s => s.kind === 'room').map(s => s.key), ['2026-11', '2026-10', '2026-09', '2025-01'], 'this month needs no door'); assert.equal(stops[stops.length - 1].kind, 'end'); assert.equal(stops.filter(s => s.kind === 'photo' || s.kind === 'line').length, 3);
  for (const at of [0, 3000, 20_000, wide - 400]) { const s = inView(stops, at, 390); assert.ok(s.length > 0 && s.length < 9, `${s.length} at ${at}`); } assert.equal(roomAt(stops, 0, 390), '2026-12'); assert.equal(roomAt(stops, wide - 390, 390), '2025-01'); assert.deepEqual(walkOf([], [], '2026-12-25', 234, 20, true).stops, []);
});
test('two rooms that can be told apart, whatever the two of them wear', () => {
  const id = (n: string) => `${n}0000000-0000-4000-8000-000000000000`; for (const [a, b] of [[null, null], ['matcha', 'matcha'], ['matcha', null], ['rose', 'blueberry'], ['mix-20', 'mix-20'], [null, 'rose'], ['blueberry', null], ['blueberry', 'blueberry'], ['strawberry', 'rose']]) { const me = { id: id('1'), name: 'a', color: a }, them = { id: id('2'), name: 'b', color: b }, x = roomsOf(me, them), y = roomsOf(them, me); assert.notEqual(x.mine.frame, x.theirs.frame, `${a} ${b}`); assert.equal(x.mine.frame, y.theirs.frame, 'the same on both phones'); }
  for (const c of ['matcha', 'cloud', 'lemon', 'bubblegum', 'mix-300']) { const r = roomOf(c, true); assert.ok(contrast('#171a2e', r.paper) > 12); assert.ok(contrast('#0f172a', r.bg) > 7); }
});
test('in the deck: theirs under its cloth comes first, one nobody has begun after the evening', () => {
  const kinds = deckOf([{ kind: 'draw', id: 'draw:1' }, { kind: 'evening', id: 'e' }, { kind: 'question', id: 'q' }], { has: () => false, today: [] }).map(c => c.kind); assert.deepEqual(kinds, ['evening', 'draw', 'question']); assert.equal(deckOf([{ kind: 'evening', id: 'e' }, { kind: 'drawme', id: 'd' }], { has: () => false, today: [] })[0].kind, 'drawme');
});
test('looked for often while they’re drawing, and less and less while nobody comes', () => {
  assert.ok(nextLook({ here: true, opened: 'x', step: 1 }, 0) < 2000); assert.ok(nextLook(null, 0) < 5000); assert.equal(nextLook(null, 9e9), 45_000); assert.equal(nextLook({ here: false, opened: 'x', step: 0 }, 9e9), 30_000);
});
test('every language has every word, with the same blanks, and nobody is he or she', () => {
  const same = (a: any, b: any, at: string) => { if (typeof a === 'string') { assert.equal(typeof b, 'string', at); assert.equal(slots(b), slots(a), at); assert.ok(b.trim() && !/[•·—–]/.test(b), at); } else if (Array.isArray(a)) { assert.equal(b.length, a.length, at); a.forEach((x, i) => same(x, b[i], `${at}.${i}`)); } else for (const k of Object.keys(a)) same(a[k], b?.[k], `${at}.${k}`); };
  for (const id of ['ja', 'ko', 'zh', 'fr', 'it', 'de', 'es', 'pt'] as const) { same(words.en, words[id], id); same(front.en, front[id], `front ${id}`); }
  for (const [l, c] of LANGS) { const W = pickUi(words, l, c); same(words.en, W, `${l}-${c}`); assert.equal(W.prompts.length, PROMPTS); assert.ok(W.prompts.every(p => slots(p) === '{name}')); assert.equal(new Set(W.prompts).size, PROMPTS); assert.equal(W.prices.length, PRICES); assert.equal(W.soldFor.length, PRICES); assert.ok(W.quotes.every(q => quoteFrom(q) && [...q].length <= 40)); assert.deepEqual(Object.keys(W.notes).sort(), [...NOTES].sort()); }
  assert.ok(!/\b(he|she|his|her|him)\b/i.test(JSON.stringify([words.en, front.en])));
  for (const v of ['es-MX', 'pt-PT'] as const) assert.ok(!/vosotr|habéis|tenéis|vuestr|móvil|você(?!s)/i.test(JSON.stringify([words[v], front[v]])), v); assert.ok(!/telemóvel|\btu\b/i.test(JSON.stringify(words.pt)));
  for (const [id, w] of Object.entries(DRAW_WORDS)) for (const [k, two] of Object.entries(w)) { assert.equal(two.length, 2); assert.ok(two.join(' ').includes('{name}'), `${id} ${k}`); assert.ok(two[0].length < 44 && two[1].length < 90, `${id} ${k}`); assert.ok(!/[•·—–]/.test(two.join())); } assert.equal(drawWords('es-AR').ready[1].includes('Jala'), true); assert.equal(drawWords(null).bought[0], 'Sold.');
});
