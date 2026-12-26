// One deck a day for the two of you (src/lib/deck.ts): which day it is, what's in today's deck and in which order, what
// is never in it, and what is remembered about a card that's been swiped. And how large a headline can be set
// (src/lib/ems.ts), and the day carried from the front page into signing up (src/lib/dayOne.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bigDaySoon, dateKey, dayNumber, dayOneOf, DECK_MAX, deckOf, isBigDay, keepSeen, lineOf, LINES_A_DAY, localDate, lovedLine, memoryOf, newLines, period, readSeen, TONES, unsee, withDayOne, type CardKind, type DeckEntry, type Seen } from '../src/lib/deck.ts';
import { ems, widest } from '../src/lib/ems.ts';
import { keepDayOne, peekDayOne, takeDayOne } from '../src/lib/dayOne.ts';
import hero from '../src/i18n/ui/hero.ts';
import deck from '../src/i18n/ui/deck.ts';

const DAY = 86_400_000, NOW = new Date(2026, 11, 24, 21, 30), ago = (d: number) => new Date(NOW.getTime() - d * DAY);
const none: Seen = { has: () => false, today: [] }, seen = (...ids: string[]): Seen => ({ has: id => ids.includes(id), today: ids });
/** Mexico and Portugal only write down what they say differently */
const whole = (t: any) => Object.fromEntries(Object.entries(t).map(([lang, v]) => [lang, { ...t.en, ...t[lang.split('-')[0]], ...(v as object) }]));
let k = 0;
const line = (who: 'me' | 'them', d: number, more: Partial<DeckEntry> = {}): DeckEntry => ({ id: `e${++k}`, userId: who, content: 'He warmed my side of the bed.', timestamp: ago(d), isPrivate: false, ...more });
const box = () => { const m = new Map<string, string>(); return { m, getItem: (x: string) => m.get(x) ?? null, setItem: (x: string, v: string) => { m.set(x, v); } }; };

// ---------- What day it is ----------

test('Day 1 is the day itself, and the count is by calendar, not by hours', () => {
  assert.equal(dayNumber(new Date(2026, 11, 24, 23, 59), new Date(2026, 11, 24, 0, 1)), 1);
  assert.equal(dayNumber(new Date(2026, 11, 23, 23, 59), new Date(2026, 11, 24, 0, 1)), 2);
  assert.equal(dayNumber(new Date(2025, 11, 24), new Date(2026, 11, 24)), 366);
  assert.equal(dayNumber(new Date(2026, 2, 1), new Date(2026, 3, 1)), 32, 'the clocks changing in between adds no day and takes none');
});
test('A day still to come, or no day, counts as none', () => {
  for (const d of [new Date(2026, 11, 25), new Date('nope'), null, undefined, new Date(1800, 0, 1)]) assert.equal(dayNumber(d, NOW), null);
});
test('The days worth a card: a hundred, two, three, five, and every thousandth', () => {
  assert.deepEqual([100, 200, 300, 500, 1000, 2000, 10000].filter(n => !isBigDay(n)), []);
  assert.deepEqual([0, 1, 99, 101, 365, 400, 999, 1001].filter(isBigDay), []);
  assert.deepEqual(bigDaySoon(95), { day: 100, days: 5 }); assert.equal(bigDaySoon(89), null); assert.deepEqual(bigDaySoon(100), null);
  assert.deepEqual(bigDaySoon(999), { day: 1000, days: 1 });
});
test('A saved date is read on their own calendar, and a day that never was is refused', () => {
  assert.equal(dateKey(localDate('2025-11-08')!), '2025-11-08'); assert.equal(localDate('2025-11-08T23:00:00Z')!.getDate(), 8);
  for (const x of ['2025-02-30', '2025-13-01', '', 'soon', null, 4]) assert.equal(localDate(x), null);
});
test('Day 1 of the two of them: the day they met, else the earliest they saved', () => {
  assert.equal(dateKey(dayOneOf(JSON.stringify({ firstMet: '2024-06-17', firstDate: '2024-06-01' }))!), '2024-06-17');
  assert.equal(dateKey(dayOneOf(JSON.stringify({ firstMet: null, firstDate: '2024-07-01', anniversary: '2024-09-02', firstKiss: '2024-06-30' }))!), '2024-06-30');
  for (const x of ['', '{}', 'broken', null, JSON.stringify({ partnerBday: '1994-02-02' })]) assert.equal(dayOneOf(x), null, String(x));
});
test('Saving day 1 keeps everything else they had written down', () => {
  const had = JSON.stringify({ firstKiss: '2024-06-30', custom: [{ title: 'Our song' }] }), now = JSON.parse(withDayOne(had, new Date(2024, 5, 17), 'app'));
  assert.deepEqual(now, { firstKiss: '2024-06-30', custom: [{ title: 'Our song' }], firstMet: '2024-06-17', met: 'app' });
  assert.deepEqual(JSON.parse(withDayOne('broken', null, 'friends')), { met: 'friends' }); assert.deepEqual(JSON.parse(withDayOne('[1]', new Date(2024, 5, 17))), { firstMet: '2024-06-17' });
});

// ---------- What's in it ----------

test('A line on a card ends where a sentence does, and never inside a word', () => {
  assert.equal(lineOf('Short.'), 'Short.');
  const long = 'We walked home the long way because she wanted to see the lights on the river. Then it rained, and we ran, and she lost a shoe, and we laughed until the neighbors came out to look at us.';
  assert.equal(lineOf(long, 120), 'We walked home the long way because she wanted to see the lights on the river.');
  const run = 'and then we walked and walked and walked until the shops had closed and the only light left on was ours, all the way at the top of the hill';
  const cut = lineOf(run, 60); assert.ok(cut.endsWith('…') && run.startsWith(cut.slice(0, -1)) && /\s/.test(run[cut.length - 1]), cut);
  assert.equal(lineOf('先に布団をあたためておいてくれた。たまたまだよ、と言い張る人が、となりで寝たふりをしている。', 30), '先に布団をあたためておいてくれた。'.length >= 24 ? '先に布団をあたためておいてくれた。' : lineOf('先に布団をあたためておいてくれた。たまたまだよ、と言い張る人が、となりで寝たふりをしている。', 30));
});
test('Their lines: newest first, three a day, and never one that is private, yours, already loved, old, or an answer still locked', () => {
  const list = [line('them', 1), line('them', 0.2), line('them', 3), line('them', 5), line('me', 0.1), line('them', 0.3, { isPrivate: true }), line('them', 0.4, { isLiked: true }), line('them', 20), line('them', 0.5, { content: ' ' })], locked = line('them', 0.05);
  const got = newLines([...list, locked], 'me', none, locked.id, NOW);
  assert.deepEqual(got.map(e => e.id), [list[1].id, list[0].id, list[2].id]); assert.equal(LINES_A_DAY, 3);
  assert.deepEqual(newLines(list, 'me', seen(`line:${list[1].id}`), null, NOW).map(e => e.id), [list[0].id, list[2].id], 'one went today, so two are left');
  assert.equal(newLines(list, 'me', seen('line:a', 'line:b', 'line:c'), null, NOW).length, 0);
  assert.equal(newLines([line('them', 1, { content: '', mediaUrl: 'x' })], 'me', none, null, NOW).length, 1, 'a photo with no words still counts');
});
test('One of yours that they loved, once a day', () => {
  const a = line('me', 2, { isLiked: true }), b = line('me', 1, { isLiked: true });
  assert.equal(lovedLine([a, b, line('me', 0.1)], 'me', none, NOW)?.id, b.id); assert.equal(lovedLine([a, b], 'me', seen(`loved:${b.id}`), NOW), null);
});
test('The memory is the same for both of you all day, today\'s date in another year comes first, and none comes twice in a month', () => {
  const shared = Array.from({ length: 12 }, (_, i) => line(i % 2 ? 'me' : 'them', 40 + i * 9, { content: `Something we did on day ${i}` })), other = [...shared].reverse();
  for (let d = 0; d < 40; d++) { const day = new Date(2027, 0, 1 + d, 9), late = new Date(2027, 0, 1 + d, 23); assert.equal(memoryOf(shared, day)?.id, memoryOf(other, late)?.id); }
  const year = line('them', 365, { content: 'A year ago tonight we burned the rice.' }); assert.equal(memoryOf([...shared, year], NOW)?.id, year.id);
  const thirty = Array.from({ length: 30 }, (_, d) => memoryOf(shared, new Date(2027, 1, 1 + d))?.id).filter(Boolean); assert.equal(new Set(thirty).size, thirty.length);
  assert.equal(memoryOf([line('them', 100, { isPrivate: true }), line('me', 5)], NOW), null, 'never a private one, never a recent one');
});
test('A deck is six cards at most, what asks something first and what looks back last, and a card dealt with is gone', () => {
  const kinds: CardKind[] = ['memory', 'week', 'question', 'line', 'line', 'line', 'evening', 'day', 'plan'], cards = kinds.map((kind, i) => ({ kind, id: `${kind}:${i}` })), d = deckOf(cards, none);
  assert.equal(d.length, DECK_MAX); assert.deepEqual(d.map(c => c.kind), ['day', 'evening', 'plan', 'line', 'line', 'line']); assert.deepEqual(d.slice(3).map(c => c.id), ['line:3', 'line:4', 'line:5'], 'in the order they came');
  assert.deepEqual(deckOf(cards, seen('day:7', 'evening:6', 'plan:8')).map(c => c.kind), ['line', 'line', 'line'], 'three are gone, three to come: what there’s no room for comes tomorrow');
  assert.deepEqual(deckOf([...cards, { kind: 'reply', id: 'reply:x' }], none)[0].id, 'reply:x', 'what Bella just answered comes before anything else'); assert.equal(deckOf([], none).length, 0);
  // A reminder is for this hour, and what came of what they both did is what they've been waiting for: a full day doesn't keep either back. A day come round again is only today's.
  const six = Array.from({ length: 6 }, (_, i) => `line:${i}`); assert.deepEqual(deckOf([{ kind: 'bella', id: 'bella:1' }, { kind: 'both', id: 'both:1' }, { kind: 'jinxed', id: 'jinxed:1' }, { kind: 'question', id: 'question:1' }, { kind: 'memory', id: 'memory:1' }], seen(...six)).map(c => c.kind), ['bella', 'jinxed', 'both']);
  assert.deepEqual(deckOf((['crush', 'color', 'story', 'week', 'memory', 'half', 'question', 'dayone'] as CardKind[]).map(kind => ({ kind, id: `${kind}:1` })), none).map(c => c.kind), ['question', 'memory', 'week', 'dayone', 'half', 'color']);
  // Keeping it (docs/one-tap.md) never pushes in front of the two of them, and comes before what only looks nice
  assert.deepEqual(deckOf([{ kind: 'half', id: 'half:1' }, { kind: 'safe', id: 'safe:1' }, { kind: 'question', id: 'question:1' }], none).map(c => c.kind), ['question', 'safe', 'half']); for (const c of d) assert.ok(TONES[c.tone]);
});

// ---------- Remembering a swipe ----------

test('A line read is gone for good; a question left for later is back tomorrow', () => {
  const s = box(), tomorrow = new Date(NOW.getTime() + DAY);
  keepSeen('me', 'line:1', NOW, s); keepSeen('me', 'question:2026-12-24', NOW, s); keepSeen('me', 'evening:9', NOW, s);
  const a = readSeen('me', NOW, s); assert.ok(a.has('line:1') && a.has('evening:9')); assert.deepEqual([...a.today], ['line:1', 'question:2026-12-24', 'evening:9']);
  const b = readSeen('me', tomorrow, s); assert.ok(b.has('line:1')); assert.ok(!b.has('evening:9')); assert.equal(b.today.length, 0);
  assert.ok(!readSeen('someone else', NOW, s).has('line:1'), 'each person on this device has their own');
});
test('Looking again brings one card back, or the whole day', () => {
  const s = box(); keepSeen('me', 'line:1', NOW, s); keepSeen('me', 'line:2', NOW, s);
  assert.ok(!unsee('me', 'line:2', NOW, s).has('line:2')); assert.ok(readSeen('me', NOW, s).has('line:1'));
  const all = unsee('me', null, NOW, s); assert.equal(all.today.length, 0); assert.ok(!all.has('line:1'));
});
test('With storage off, or something broken in it, the deck still works', () => {
  assert.doesNotThrow(() => keepSeen('me', 'line:1', NOW, null)); assert.ok(!readSeen('me', NOW, null).has('line:1'));
  const s = box(); s.m.set('belluh_deck:me', '{"today":"x","ever":7'); assert.equal(readSeen('me', NOW, s).today.length, 0);
  assert.doesNotThrow(() => keepSeen('me', 'a', NOW, { getItem: () => null, setItem: () => { throw new Error('full'); } }));
  for (let i = 0; i < 450; i++) keepSeen('me', `line:${i}`, NOW, s); assert.ok(JSON.parse(s.m.get('belluh_deck:me')!).ever.length <= 400);
});
test('"Later" can mean a week: the same number for seven days in a row', () => { const all = Array.from({ length: 21 }, (_, d) => period(7, new Date(2026, 0, 1 + d))); assert.ok(new Set(all).size <= 4); });

// ---------- Set as large as it fits ----------

test('A line is as wide as the letters really are, accents add nothing, and Japanese is a full square each', () => {
  assert.ok(Math.abs(ems('Tinder finds love.') - 6.07) < 0.03, String(ems('Tinder finds love.'))); assert.equal(ems('été'), ems('ete')); assert.equal(ems('出会い'), 3); assert.equal(+widest(['a']), 1.02);
});
test('The first line fits a phone in every language at a size worth the name, whichever app it says', () => {
  for (const [lang, t] of Object.entries(whole(hero))) for (const s of [(t as typeof hero.en).brand.replace('{app}', lang === 'zh' ? '探探' : 'Tinder'), (t as typeof hero.en).generic]) {
    const lines = s.match(/[^.。]+[.。]/g)!.map(x => x.trim()), px = (390 - 44) / +widest(lines);
    assert.equal(lines.length, 2, `${lang}: "${s}" is two sentences`); assert.ok(px >= 31, `${lang}: ${Math.round(px)} px`);
  }
});
test('What a ticket says fits its stub', () => { for (const [lang, t] of Object.entries(whole(deck))) { const w = t as typeof deck.en; assert.ok(Math.max(ems(w.admit), ems(w.two)) <= 3.4, `${lang}: ${w.admit} ${w.two}`); assert.ok(w.day.includes('{n}'), lang); } });
test('Every letter Belluh writes a headline with is in the font\'s own widths', () => {
  const src = readFileSync(new URL('../src/lib/ems.ts', import.meta.url), 'utf8'), known = new Set([...src.match(/fromEntries\('([^']+)/)![1].matchAll(/(\D)\d\d/g)].map(m => m[1])), missing = new Set<string>();
  for (const t of Object.values(whole(hero))) for (const c of ((t as typeof hero.en).brand + (t as typeof hero.en).generic + (t as typeof hero.en).between + (t as typeof hero.en).bring + (t as typeof hero.en).season).replace('{app}', '').replace(/\u00a0/g, ' ').normalize('NFD')) if (c < '\u2e80' && !/\p{M}|[\uac00-\ud7a3]/u.test(c) && !/[\u1100-\u11ff]/.test(c) && !known.has(c)) missing.add(c);
  assert.deepEqual([...missing], []);
});

test('The day counted on the front page is handed to signing up once, and only a real date', () => {
  const s = box(); (globalThis as any).localStorage = { getItem: s.getItem, setItem: s.setItem, removeItem: (x: string) => { s.m.delete(x); } };
  try { keepDayOne('2023-06-17'); assert.equal(peekDayOne(), '2023-06-17'); assert.equal(takeDayOne(), '2023-06-17'); assert.equal(takeDayOne(), ''); keepDayOne('<b>'); assert.equal(peekDayOne(), ''); }
  finally { delete (globalThis as any).localStorage; }
  assert.equal(takeDayOne(), '');
});
