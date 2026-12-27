// The kiss (docs/kiss.md): what's kept of it, how two thumbs are read, what it looks like, and what's said about it, everywhere
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ACTS, band, factsOf, KEPT, LEAST, MOST, read, whole, write, yearsOf, type Kiss } from '../src/lib/kiss/kiss.ts';
import { Hold, ONCE, SLIP } from '../src/lib/kiss/hold.ts';
import { bendsOf, gapAt, lineOf, seedOf, spanAt, svgOf, thickAt, toneOf } from '../src/lib/kiss/print.ts';
import { actAt } from '../src/lib/kiss/where.ts';
import { COLORS, contrast, monthColor } from '../src/lib/colors.ts';
import { roomOf } from '../src/lib/draw/day.ts';
import { walkOf } from '../src/lib/draw/walk.ts';
import { wallOf } from '../src/lib/kiss/wall.ts';
import { deckOf, DECK_MAX, ROUNDS, roundOf, type CardKind } from '../src/lib/deck.ts';
import { costsOf, COSTED } from '../src/lib/word/where.ts';
import kissUi from '../src/i18n/ui/kiss.ts';
import frontUi from '../src/i18n/ui/kissFront.ts';
import wordUi from '../src/i18n/ui/word.ts';
import { pickUi } from '../src/i18n/ui.ts';
import { HOMES } from '../src/i18n/place.ts';
import { KISS_CALL } from '../supabase/functions/_shared/kisswords.ts';
import { DISCREET, DISCREET_ZONES, NEUTRAL, onLock } from '../supabase/functions/_shared/lockscreen.ts';
import { DISCREET_DEFAULT } from '../src/lib/discreet.ts';
import { placeIn } from '../src/i18n/place.ts';
import { kissLine } from '../supabase/functions/_shared/kisses.ts';

const K = (x: Partial<Kiss> = {}): Kiss => ({ ms: 6400, act: 'kiss', first: 0, wait: 800, let: 1, at: [[1, -2], [0, 3]], shake: [[1, 1, 2, 1, 0, 3, 1], [1, 0, 1, 1, 0, 1, 1]], ...x });
const LANGS = [['en', 'US'], ['ja', 'JP'], ['ko', 'KR'], ['zh', 'CN'], ['fr', 'FR'], ['it', 'IT'], ['de', 'OTHER'], ['es', 'ES'], ['es', 'MX'], ['pt', 'BR'], ['pt', 'PT']] as const;
const OWN = readdirSync(new URL('../src/i18n/own', import.meta.url)).filter(f => f.endsWith('.ts')).map(f => f.slice(0, -3)), PACKS = Object.fromEntries(await Promise.all(OWN.map(async id => [id, (await import(`../src/i18n/own/${id}.ts`)).default])));

test('What’s kept of a kiss is one short line, and it comes back whole', () => {
  for (const k of [K(), K({ ms: 590, shake: [[4], [9]] }), K({ act: 'hug', first: null, wait: 0, let: null }), K({ act: 'hands', ms: 71_234, shake: [Array(72).fill(3), Array(72).fill(0)] }), K({ at: [[-8, 8], [8, -8]], wait: 64_300 })]) assert.deepEqual(read(write(k)), k);
  const long = write(K({ ms: MOST, shake: [Array(600).fill(9), Array(600).fill(1)] })); assert.ok(long.length < 240); assert.equal(read(long)!.shake[0].length, KEPT); assert.equal(read(long)!.ms, MOST);
});
test('Nothing else is taken for one', () => {
  for (const x of ['', null, 7, {}, 'k1', 'k2-4xs-001-8-9a7b-111-010', 'k1-4xs-301-8-9a7b-111-010', 'k1-4xs-001-8-9a7z-111-010', 'k1-1-001-8-9a7b-1-0', 'k1-zzzz-001-8-9a7b-1-0', `${write(K())}"><script>`, `${write(K())}\n`]) assert.equal(read(x), null, String(x));
  // The database takes exactly the same ones
  const sql = readFileSync(new URL('../supabase/migrations/20261229010000_kisses.sql', import.meta.url), 'utf8'), rule = new RegExp(/line ~ '([^']+)'/.exec(sql)![1]); for (const k of [K(), K({ act: 'hands', let: null, first: null, wait: 0 }), K({ ms: 71_000, shake: [Array(71).fill(1), Array(71).fill(2)] })]) assert.match(write(k), rule);
});
test('Both thumbs down starts it, the first one up ends it, and it knows whose that was', () => {
  const h = new Hold('kiss', 90); assert.equal(h.tick(0), 'none'); assert.ok(h.press(1, 0, 100, 200, 1000)); assert.equal(h.phase, 'one'); assert.equal(h.alone, 0);
  assert.ok(h.press(2, 1, 180, 210, 3400)); assert.equal(h.phase, 'both'); assert.equal(h.press(3, 1, 0, 0, 3500), false, 'there are two already');
  h.lift(2, 9800); assert.equal(h.tick(9800 + SLIP - 10), 'both', 'it may come back'); assert.equal(h.tick(9800 + SLIP + 10), 'done'); assert.equal(h.result!.ms, 6400); assert.equal(h.result!.let, 1); assert.equal(h.result!.first, 0); assert.equal(h.result!.wait, 2400);
});
test('Whichever thumb comes first has the half it’s on, and the other one gets the other', () => {
  const h = new Hold(); h.press(7, 1, 0, 0, 0); assert.equal(h.alone, 1); h.press(8, 1, 0, 0, 500); assert.equal(h.phase, 'both', 'also when both are on the same half'); h.lift(8, 3000); h.tick(3500); assert.equal(h.result!.first, 1); assert.equal(h.result!.let, 0);
  const g = new Hold(); g.press(1, 0, 0, 0, 0); g.lift(1, 900); assert.equal(g.phase, 'none', 'and whoever goes again before the other one is there never was'); assert.equal(g.press(4, 1, 0, 0, 1000), true); assert.equal(g.alone, 1);
});
test('A thumb that slips and comes straight back never left', () => {
  const h = new Hold(); h.press(1, 0, 0, 0, 0); h.press(2, 1, 0, 0, 100); h.lift(1, 2000); assert.ok(h.press(9, 0, 4, 4, 2000 + SLIP - 20)); assert.equal(h.tick(5000), 'both'); h.lift(9, 6100); h.tick(7000); assert.equal(h.result!.ms, 6000); assert.equal(h.result!.let, 0);
});
test('Both up at the same moment, and neither was first', () => {
  const h = new Hold(); h.press(1, 0, 0, 0, 0); h.press(2, 1, 0, 0, 0); h.lift(1, 4000); h.lift(2, 4000 + ONCE - 10); assert.equal(h.phase, 'done', 'nothing to wait for'); assert.equal(h.result!.let, null); assert.equal(h.result!.ms, 4000);
  const g = new Hold(); g.press(1, 0, 0, 0, 0); g.press(2, 1, 0, 0, 0); g.lift(1, 4000); g.lift(2, 4000 + ONCE + 40); assert.equal(g.result!.let, 0);
});
test('It ends by itself after ten minutes, and can be done without holding anything', () => {
  const h = new Hold(); h.press(1, 0, 0, 0, 0); h.press(2, 1, 0, 0, 0); assert.equal(h.tick(MOST - 1), 'both'); assert.equal(h.tick(MOST), 'done'); assert.equal(h.result!.ms, MOST);
  const t = new Hold('hug'); t.start(100); assert.equal(t.phase, 'both'); t.stop(5100); assert.deepEqual([t.phase, t.result!.ms, t.result!.first, t.result!.let, t.result!.wait, t.result!.act], ['done', 5000, null, null, 0, 'hug'], 'nobody was first, nobody let go'); assert.deepEqual(factsOf(t.result!), []);
});
test('How much a thumb moved is written down second by second', () => {
  const h = new Hold('kiss', 100); h.press(1, 0, 100, 100, 0); h.press(2, 1, 200, 100, 0); for (let i = 1; i <= 20; i++) h.move(1, 100 + (i % 2) * 10, 100, 1000 + i * 40); h.lift(2, 3000); h.tick(4000);
  assert.deepEqual(h.result!.shake[1], [0, 0, 0]); assert.equal(h.result!.shake[0][0], 0); assert.ok(h.result!.shake[0][1] > 5); assert.equal(h.result!.shake[0].length, 3);
});
test('The picture that grows is the one that stays: what it’s drawn from is known when the second thumb comes down', () => {
  const h = new Hold('kiss', 90); h.press(1, 0, 40, 30, 0); h.press(2, 1, 70, 20, 1234); const live = h.sofar(2000), seed = seedOf(live); h.move(1, 48, 33, 2500); h.lift(1, 9000); h.tick(9900); const end = h.result!; assert.equal(seedOf(end), seed); assert.equal(seedOf(read(write(end))!), seed, 'on every other phone as well');
  assert.deepEqual(bendsOf(live, 0, 1, seed), { phase: bendsOf(end, 0, 1, seed).phase, size: bendsOf(end, 0, 1, seed).size }); assert.notEqual(seedOf(K()), seedOf(K({ wait: 900 }))); assert.notEqual(seedOf(K()), seedOf(K({ at: [[1, -1], [0, 3]] })));
});
test('However long it was, it’s a heart, and all of it is on the paper', () => {
  for (const s of [0, 1, 3, 6, 14, 38, 75, 180, 600]) {
    const k = K({ ms: s * 1000, shake: [Array(9).fill(s % 10), Array(9).fill(4)] }), half = spanAt(s), b = [bendsOf(k, 0, s, 5), bendsOf(k, 1, s, 5)]; let l = 0, r = 0, top = 0, low = 0;
    for (const side of [0, 1] as const) { const p = lineOf(side, s * gapAt(s), { phase: b[side].phase[s], size: b[side].size[s] }, k.at[side]); for (let i = 0; i < p.length; i += 2) { l = Math.min(l, p[i]); r = Math.max(r, p[i]); top = Math.min(top, p[i + 1]); low = Math.max(low, p[i + 1]); } }
    assert.ok(-l <= half * 1.14 && r <= half * 1.14, `${s} s: ${(-l / half).toFixed(2)} ${(r / half).toFixed(2)}`); assert.ok((r - l) / (low - top) > 1.05, `${s} s is wider than it’s high`); assert.ok(thickAt(s) < gapAt(s) * .63, 'there’s room between two rings');
    // Two lobes: in the middle it's lower than on either side
    const peak = (x0: number, x1: number) => { let y = 0; for (const side of [0, 1] as const) { const p = lineOf(side, s * gapAt(s), null); for (let i = 0; i < p.length; i += 2) if (p[i] >= x0 && p[i] <= x1) y = Math.min(y, p[i + 1]); } return y; }; assert.ok(peak(-half * .06, half * .06) > peak(-half, -half * .3) * .93, `${s} s has a dip in the middle`);
  }
  for (let n = 1; n < 200; n++) { assert.ok(gapAt(n) < gapAt(n - 1)); assert.ok(spanAt(n) > spanAt(n - 1), 'and it only ever grows'); }
});
test('A ring a second', () => { for (const [ms, n] of [[900, 0], [1000, 1], [6400, 6], [14_290, 14]]) { const d = svgOf(K({ ms }), 1, [{ ground: '#fff', ink: '#000' }, { ground: '#fff', ink: '#111' }]); assert.deepEqual(d.sides.map(s => s.rings.length), [n, n]); } assert.equal(whole(900), 1); assert.equal(whole(6400), 6); });
test('An ink for every color anybody can wear, to be seen on both halves', () => {
  const all = [...COLORS, ...Array.from({ length: 12 }, (_, m) => monthColor(new Date(2027, m, 9)))].map(c => ({ key: c.key, t: toneOf(roomOf(c.key, true).frame) })); all.push({ key: 'rose', t: toneOf(roomOf(null, true).frame) }, { key: 'blue', t: toneOf(roomOf(null, false).frame) });
  for (const a of all) { assert.ok(contrast(a.t.ink, a.t.ground) > 2.4, `${a.key} on its own half: ${contrast(a.t.ink, a.t.ground).toFixed(2)}`); for (const b of all) assert.ok(contrast(a.t.ink, b.t.ground) > 2.1, `${a.key} on ${b.key}`); assert.ok(contrast('#0f172a', a.t.ground) > 9, `what’s written on ${a.key}`); }
});
test('What’s true about it, who let go first before anything else', () => {
  assert.deepEqual(factsOf(K()), [{ say: 'let', who: 1 }]); assert.deepEqual(factsOf(K({ let: null })), [{ say: 'both' }]); assert.deepEqual(factsOf(K({ wait: 7300 })), [{ say: 'let', who: 1 }, { say: 'wait', who: 0, n: 7 }]);
  assert.deepEqual(factsOf(K({ shake: [[7, 8, 9, 7], [1, 1, 0, 1]] }))[1], { say: 'moved', who: 0 }); assert.deepEqual(factsOf(K({ shake: [[2, 1, 2, 1], [0, 0, 0, 0]] }))[1], { say: 'still', who: 1 }); assert.equal(factsOf(K({ shake: [[2, 1], [2, 1]] })).length, 1, 'and nothing that isn’t');
  assert.deepEqual([600, 1500, 3000, 6000, 10_000, 20_000, 60_000, MOST].map(band), [1, 2, 3, 4, 5, 6, 7, 7]); assert.ok(LEAST < 1000);
});

test('Over midnight on New Year’s Eve it lasts from one year to the next, and nothing else does', () => {
  const at = (...x: [number, number, number, number, number, number]) => new Date(...x).getTime(); assert.deepEqual(yearsOf(at(2027, 0, 1, 0, 0, 4), 9000), [2026, 2027]); assert.equal(yearsOf(at(2027, 0, 1, 0, 0, 12), 9000), null, 'all of it in the new one'); assert.equal(yearsOf(at(2026, 11, 31, 23, 59, 59), 9000), null); assert.equal(yearsOf(at(2027, 0, 2, 0, 0, 4), 9000), null, 'any other midnight is just late');
});

test('Every word of it in every language, and none of them a leftover', () => {
  const en = kissUi.en, shape = (a: any, b: any, at: string) => { for (const k of Object.keys(a)) { if (Array.isArray(a[k])) assert.equal(b[k]?.length, a[k].length, `${at}.${k}`); const x = JSON.stringify(b[k]), y = JSON.stringify(a[k]); for (const s of ['{n}', '{name}', '{y}', '{t}', '{a}', '{b}']) assert.equal(x.split(s).length, y.split(s).length, `${at}.${k} has its ${s}`); assert.doesNotMatch(x, /[—•·]/, `${at}.${k}`); } };
  for (const [l, c] of LANGS) { const t = pickUi(kissUi, l, c); shape(en, t, `${l}-${c}`); if (l !== 'en') for (const k of Object.keys(en) as (keyof typeof en)[]) assert.notDeepEqual(t[k], en[k], `${l}.${k} is still English`); shape(frontUi.en, pickUi(frontUi, l, c), `front ${l}`); }
  for (const id of OWN) { const w = PACKS[id].kiss; shape(Object.fromEntries(Object.keys(w).map(k => [k, (en as any)[k]])), w, id); for (const k of ['ask', 'go', 'secs', 'let', 'long', 'every', 'rules', 'pay']) assert.ok(w[k], `${id}.${k}`); for (const k of Object.keys(w)) if (!(k === 'hush0' && w[k] === 'Stop')) assert.notDeepEqual(w[k], (en as any)[k], `${id}.${k} is still English`); }
  assert.equal(en.ask.length, ACTS.length); assert.equal(en.long.length, 7);
});
test('Where a kiss isn’t talked about it’s a hand or a hug, and the words there never bring it up by themselves', () => {
  for (const p of ['AE', 'SA', 'EG', 'ID', 'MY', 'BD']) assert.equal(actAt(p), 'hands', p); assert.equal(actAt('IN'), 'hug'); for (const p of ['US', 'JP', 'FR', 'IT', 'BR', 'NG', 'TR', 'TH', 'IL']) assert.equal(actAt(p), 'kiss', p); assert.equal(actAt(null), 'kiss'); for (const p of HOMES) assert.ok(ACTS.includes(actAt(p)));
  for (const [id, word] of [['ar', 'قبل'], ['id', 'cium'], ['ms', 'cium'], ['bn', 'চুমু'], ['hi', 'पप्पी']] as const) { assert.notEqual(actAt(null, id), 'kiss'); const w = PACKS[id].kiss; for (const k of ['name', 'docTitle', 'docLine', 'askB', 'next', 'waits', 'shut', 'tap', 'let', 'both', 'long', 'every', 'everyB', 'rules', 'yours', 'apart', 'tonight', 'tonightText', 'asked', 'pay', 'openB', 'openGo', 'hear', 'play', 'turn', 'sent', 'song', 'whole', 'more', 'ready', 'send']) assert.ok(!JSON.stringify(w[k]).toLowerCase().includes(word), `${id}.${k}`); }
});
test('What both phones say gives nothing away', () => {
  assert.equal(Object.keys(KISS_CALL).length, 11); for (const [id, [title, body]] of Object.entries(KISS_CALL)) { assert.ok(title.length <= 14, id); assert.ok(body.includes('{name}'), id); assert.doesNotMatch(`${title} ${body}`, /kiss|キス|뽀뽀|키스|亲|吻|baiser|bisou|bac[io]|kuss|küss|bes[oa]|beij/i, id); }
});
test('Bella knows the numbers, whose thumb it was, and when to say nothing', () => {
  const names = { a: 'Sam', b: 'Maya' }, row = (owner: string, day: string, ms: number, let_: 0 | 1 | null, act: Kiss['act'] = 'kiss') => ({ owner, day, ms, line: write(K({ ms, let: let_, act })) }), today = row('a', '2027-02-10', 6400, 1), long = row('b', '2027-02-09', 14_300, 0, 'hug');
  const t = kissLine([today, long], 23, long, [{ name: 'Sam', n: 3 }, { name: 'Maya', n: 0 }], names, '2027-02-10')!; assert.match(t, /23 so far/); assert.match(t, /Today: 6\.4 seconds, Maya let go first\./); assert.match(t, /The longest: 14\.3 seconds \(a hug\), Maya let go first, on 2027-02-09/, 'the left thumb is whoever held the phone'); assert.match(t, /Still owed[^.]*: Sam 3\./); assert.match(t, /Never grade it, never tell them to/);
  const far = kissLine([today], 23, null, [], names, '2027-02-10', { open: 4, last: row('a', '2027-02-09', 14_200, 0, 'hands') })!; assert.match(far, /The last time: 14\.2 seconds \(holding hands\), Sam let go first, on 2027-02-09/); assert.match(far, /Open now: 4\./); assert.match(kissLine([], 0, null, [], names, '2027-02-10', { open: 0, last: row('a', '2027-02-09', 4000, null) })!, /None is open/);
  assert.match(kissLine([row('a', '2027-02-08', 2000, null)], 1, null, [], names, '2027-02-10')!, /None yet today/); assert.equal(kissLine([], 0, null, [], names, '2027-02-10'), null);
});
test('Where a name on a lock screen can put somebody in danger, there is none', () => {
  assert.deepEqual([...DISCREET].sort(), [...DISCREET_DEFAULT].sort(), 'the same places as in the app'); const m = { title: 'Maya has drawn you.', body: 'Maya', url: '/?tab=draw', tag: 'draw-drew' };
  for (const who of [{ country: 'NG' }, { country: 'ae' }, { country: null, timezone: 'Africa/Lagos' }, { country: 'FR', timezone: 'Asia/Dubai' }]) { const x = onLock(m, { lang: 'fr-FR', ...who }); assert.equal(x.title, 'Belluh'); assert.equal(x.body, NEUTRAL.fr); assert.equal(x.url, m.url, 'and it still opens where it is'); } assert.deepEqual(onLock({ title: 'Now.', body: 'Find Maya. One phone, two thumbs.', tag: 'kiss' }, { country: 'KE' }), { title: 'Now.', body: '', tag: 'kiss' });
  assert.deepEqual(onLock(m, { country: 'FR', timezone: 'Europe/Paris' }), m); assert.deepEqual(onLock(m, null), m); for (const z of DISCREET_ZONES) { const p = placeIn(z); if (p) assert.ok(DISCREET.has(p), `${z} is in ${p}`); }
});
test('A kiss pays for a kiss: where a slip costs something else, it’s left alone', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261229010000_kisses.sql', import.meta.url), 'utf8'), not = /s\.lang not in \(([^)]+)\)/.exec(sql)![1].match(/[\w-]+/g)!.sort(), first = (list: string, own: any) => costsOf(list, own, true)[0][0];
  const else_ = [...LANGS.map(([l, c]) => [l === 'es' && c === 'MX' ? 'es-MX' : l === 'pt' && c === 'PT' ? 'pt-PT' : l, pickUi(wordUi, l, c)]), ...OWN.map(id => [id, PACKS[id].word]), ...COSTED.map(id => [id, { costs2: [['?', '']], costsN: [] }])].filter(([list, own]) => first(list as string, own) !== '💋').map(([l]) => l as string).sort(); assert.deepEqual(not, else_);
});

test('On the wall the day’s kiss is first, then what they drew, then what they wrote', () => {
  const day = '2027-02-10', k = { id: 'x', day, at: 5, line: write(K()), kiss: K(), late: null, paid: 0, owner: 'me' }, { stops } = walkOf([], [{ id: 'l', day, text: 'We walked home', photo: null, who: 'Sam', at: 9 }, { id: 'kiss:x', day, text: '', photo: null, who: '', at: 5, kiss: k, times: 2 }], '2027-02-11', 270, 0, true);
  assert.deepEqual(stops.filter(s => s.kind !== 'end').map(s => s.kind), ['kiss', 'line']); assert.equal((stops[0] as any).day, day, 'and says which day that was'); assert.equal((stops[1] as any).day, null); assert.ok(stops[1].x >= stops[0].x + stops[0].w);
  assert.deepEqual(wallOf([k, { ...k, id: 'y', kiss: K({ ms: 9000 }) }, { ...k, id: 'z', day: '2027-02-09' }]).map(h => [h.id, h.times]), [['kiss:y', 2], ['kiss:z', 1]], 'one a day, the longest');
});

test('One thing a day the two of them do, in turn, the same for both, and after six cards the day is over', () => {
  const days = Array.from({ length: 6 }, (_, i) => roundOf(new Date(2026, 11, 26 + i, 9))); assert.deepEqual(days.slice(0, 3).sort(), [...ROUNDS].sort()); assert.deepEqual(days.slice(3), days.slice(0, 3)); assert.equal(roundOf(new Date(2026, 11, 26, 0, 5)), roundOf(new Date(2026, 11, 26, 23, 55)));
  const has = (['question', 'line', 'line', 'half', 'dayone', 'color', 'week', 'story', 'memory'] as CardKind[]).map((kind, i) => ({ kind, id: `${kind}:${i}` })), seen = (...ids: string[]) => ({ has: (id: string) => ids.includes(id), today: ids });
  assert.equal(deckOf(has, seen()).length, DECK_MAX); const four = has.slice(0, 4).map(c => c.id); assert.equal(deckOf(has, seen(...four)).length, 2, 'four gone, two to come'); assert.equal(deckOf(has, seen(...has.slice(0, 6).map(c => c.id))).length, 0, 'and then it’s over');
  assert.deepEqual(deckOf([...has, { kind: 'evening', id: 'evening:x' }, { kind: 'kiss', id: 'kiss:now' }], seen(...has.slice(0, 6).map(c => c.id))).map(c => c.kind), ['kiss', 'evening'], 'but whoever’s waiting for an answer isn’t left waiting, and now is now');
});
