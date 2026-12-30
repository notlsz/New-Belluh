// What a day begins with other people in it (docs/day.md): one list for a group chat, a letter for a later day, a place's first hundred, and the founder's numbers (docs/numbers.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { between, daysOf, nextOn, openTwoOn, ranked, sealTwo, twoFrom } from '../src/lib/day/all.ts';
import { forWhich, LONGEST, openLetter, opensOn, sealLetter, until } from '../src/lib/day/letter.ts';
import { ahead } from '../src/lib/day/count.ts';
import { cameWith, letterLink, letters, listLink, ownLink, tableId } from '../src/lib/day/link.ts';
import { newKey } from '../src/lib/ask/quiz.ts';
import { isPlace } from '../src/lib/day/api.ts';
import { countries, overall, parts, PARTS, rules, type Raw } from '../src/lib/numbers.ts';
import { deckOf } from '../src/lib/deck.ts';
import { LETTER_WORDS } from '../supabase/functions/_shared/letterwords.ts';
import dayMore from '../src/i18n/ui/dayMore.ts';
import ourDays from '../src/i18n/ui/ourDays.ts';
import { pickUi } from '../src/i18n/ui.ts';

const now = new Date(2026, 11, 30, 9), ORIGIN = 'https://belluh.com', at = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const SQL = readFileSync(new URL('../supabase/migrations/20270102010000_everybody.sql', import.meta.url), 'utf8');

test('Two on a list are two names and a day that has been; whatever else a phone sends is nobody’s', async () => {
  assert.deepEqual(twoFrom({ a: ' Maya ', b: 'Dan', d: '2025-11-14', more: 1 }, now), { a: 'Maya', b: 'Dan', d: '2025-11-14' }); assert.equal(twoFrom({ a: 'Maya', b: '', d: '2025-11-14' }, now), null); assert.equal(twoFrom({ a: 'Maya', b: 'Dan', d: '2030-01-01' }, now), null); assert.equal(twoFrom(null, now), null);
  assert.deepEqual(twoFrom({ a: 'Nana', b: 'Joe', d: '1962-06-02', u: '2019-03-01' }, now)?.u, '2019-03-01'); assert.equal(twoFrom({ a: 'A', b: 'B', d: '2020-01-01', u: '2019-01-01' }, now)?.u, undefined, 'no last day before the first');
  const key = newKey(), t = { a: 'Maya', b: 'Dan', d: '2025-11-14' }, shut = await sealTwo(t, key); assert.ok(!/Maya|Dan|2025/.test(shut)); assert.deepEqual(await openTwoOn(shut, key, now), t); assert.equal(await openTwoOn(shut, newKey(), now), null);
});
test('The longest first, and theirs who aren’t counting any more stand still', () => {
  const l = ranked([{ n: 1, a: 'Maya', b: 'Dan', d: '2025-11-14' }, { n: 2, a: 'Nana', b: 'Joe', d: '1962-06-02', u: '2019-03-01' }, { n: 3, a: 'Priya', b: 'Tom', d: '2025-11-14' }], now); assert.deepEqual(l.map(x => x.n), [2, 1, 3], 'on the same day whoever was there first');
  assert.equal(l[1].days, 412); assert.equal(l[0].days, Math.round((Date.UTC(2019, 2, 1) - Date.UTC(1962, 5, 2)) / 86_400_000) + 1); assert.equal(daysOf(l[0], new Date(2030, 0, 1)), l[0].days); assert.equal(between(l), 412 * 2 + l[0].days);
  const next = nextOn(l, now)!; assert.equal(next.row.n, 1, 'never whoever has stopped counting'); assert.equal(next.big.day, 500); assert.equal(nextOn([l[0]], now), null);
});
test('A list’s link shows nobody how to take names off it', async () => {
  const owner = letters(32), id = await tableId(owner), key = newKey(), url = listLink(ORIGIN, '/de/day', { id, key }), u = new URL(url); assert.equal(u.pathname + u.search, '/de/day'); assert.ok(!url.includes(owner)); assert.deepEqual(cameWith(u.hash, now), { is: 'list', l: { id, key } });
  assert.match(SQL, /left\(word_hash\(p_key\), 24\) = p_id/);
});

test('A letter is for a day worth waiting for, and none so far off that nobody can promise we’ll be there', () => {
  const l = forWhich(at('2025-11-14'), now, 'US'); assert.ok(l.length >= 4); assert.ok(l.every(b => +b.on > +now && +b.on - +now < 4000 * 86_400_000)); assert.equal(l[0].day, 500); assert.equal(opensOn(l[0]), '2027-03-28'); assert.equal(until('2027-03-28', now), 88); assert.equal(until('2026-12-30', now), 0); assert.equal(until('2026-12-29', now), -1);
  assert.match(SQL, /p_opens > v_today \+ 4100/, 'the server takes a little more than the page offers');
});
test('What it says is nowhere but in the letter', async () => {
  const key = newKey(), text = 'I knew before you sat down. 🌧️', shut = await sealLetter(text, key); assert.ok(!shut.includes('knew')); assert.equal(await openLetter(shut, key), text); assert.equal(await openLetter(shut, newKey()), null); assert.equal((await openLetter(await sealLetter('x'.repeat(LONGEST + 50), key), key))!.length, LONGEST); assert.ok((await sealLetter('愛'.repeat(LONGEST), key)).length < 9000, 'the longest one there is still fits');
  const e = { id: letters(12), key, day: 500, on: '2027-03-28', from: 'Maya', to: 'Dan' }, url = letterLink(ORIGIN, '/day', e), came = cameWith(new URL(url).hash, now); assert.equal(new URL(url).pathname + new URL(url).search, '/day'); assert.deepEqual(came, { is: 'letter', l: e });
  assert.deepEqual(cameWith(new URL(ownLink(ORIGIN, '/day', '2025-11-14', true)).hash, now), { is: 'own', d: '2025-11-14', lock: true });
});
test('The days somebody counts are the ones they count there', () => {
  const names = (one: string, place: string | null) => ahead(at(one), now, 3, place).map(b => (b.years ? `${b.years}y` : b.months ? `${b.months}m` : b.day)), young = '2026-12-10';
  assert.deepEqual(names(young, 'BR').slice(0, 2), ['1m', '2m'], 'in Brazil every month of the first year'); assert.deepEqual(names(young, 'KR').slice(0, 2), [22, 100], 'in Korea day 22, then 100'); assert.deepEqual(names(young, 'JP')[0], '1m'); assert.equal(names(young, 'US')[0], 100); assert.ok(!names('2020-01-01', 'BR').some(x => String(x).endsWith('m')), 'nobody counts months after the first year');
});

const zero: Raw = { today: '2026-12-30', counts: {}, people: 0, couples: 0, couples_week: 0, used: [], late: 0, back: null, lists: 0, kept: { of: 0, n: 0 }, zones: {}, dated: { of: 0, n: 0 }, paying: 0, miss: { very: 0, little: 0, no: 0 }, said: [], places: [] };
test('With nobody here it’s nothing out of ten, and says how many are missing', () => { const l = rules(zero); assert.equal(l.length, 10); assert.equal(overall(l), 0); assert.ok(l.every(r => r.score === null ? r.more > 0 : r.score === 0)); });
test('Ten out of ten is what each of the ten would want to see, and no more than ten', () => {
  const l = rules({ ...zero, counts: { list: [90, 0, 0], list_via: [30, 0, 0], day_table: [30, 0, 0], day_via: [15, 0, 0] }, used: Object.values(PARTS).map(w => [w[0], 50] as [string, number]), late: 100, back: { of: 50, n: 30 }, lists: 400, kept: { of: 900, n: 300 }, zones: Object.fromEntries('Europe/Zagreb Asia/Seoul Asia/Tokyo Europe/Paris Europe/Rome America/New_York Europe/Berlin America/Sao_Paulo Africa/Cairo Asia/Bangkok'.split(' ').map(z => [z, 12])), dated: { of: 100, n: 6 }, paying: 140, miss: { very: 120, little: 60, no: 60 }, places: [{ code: 'x', name: 'X', seats: 100, left: 0, said: 300, open: true }] });
  assert.deepEqual(l.map(r => r.score), Array(10).fill(10)); assert.equal(overall(l), 10);
});
test('Few people say nothing about a share, and one place is judged by its own seats', () => {
  const l = rules({ ...zero, counts: { list: [3, 0, 0], list_via: [3, 0, 0] }, miss: { very: 5, little: 0, no: 0 }, places: [{ code: 'a', name: 'A', seats: 100, left: 90, said: 1, open: true }, { code: 'b', name: 'B', seats: 20, left: 5, said: 1, open: true }] }); assert.equal(l[0].score, null); assert.equal(l[0].more, 27); assert.equal(l[8].score, null); assert.match(l[1].now, /^B: 15 of the first 20/); assert.equal(l[1].score, 7.5);
  assert.deepEqual(countries({ 'America/New_York': 4, 'America/Chicago': 3, 'Europe/Zagreb': 1, 'Mars/Base': 9 }), [['US', 7], ['HR', 1]]); assert.deepEqual(parts({ used: [['kiss', 9], ['far', 4], ['word', 10]], late: 20 }).slice(0, 2), [{ name: 'The word', n: 10, share: .5 }, { name: 'The kiss', n: 9, share: .45 }]);
});
test('What the database counts is what the page reads', () => { for (const k of ['today', 'counts', 'people', 'couples', 'couples_week', 'used', 'late', 'back', 'lists', 'kept', 'zones', 'dated', 'paying', 'miss', 'said', 'places']) assert.ok(SQL.includes(`'${k}'`), k); assert.match(SQL, /if not numbers_key\(p_key\) then return null/); assert.ok(!/[a-z2-9]{32}'/.test(SQL.replace(/[0-9a-f]{64}/g, '')), 'the key itself is nowhere in it'); });

test('A letter that opens today comes before anything but the kiss, and the question we ask ourselves never pushes anything out', () => {
  const none = { has: () => false, today: [] }, order = deckOf([{ kind: 'word', id: 'word:1' }, { kind: 'letter', id: 'letter:a' }, { kind: 'kiss', id: 'kiss:1' }, { kind: 'seat', id: 'seat:1' }], none).map(c => c.kind); assert.deepEqual(order, ['kiss', 'letter', 'seat', 'word']);
  const full = deckOf([{ kind: 'miss', id: 'miss:it' }, ...['question', 'jinx', 'crush', 'color', 'half', 'story', 'line'].map(k => ({ kind: k as any, id: `${k}:1` }))], none).map(c => c.kind); assert.equal(full.length, 6); assert.ok(full.indexOf('miss') > full.indexOf('question'));
});
test('It’s said in every language, and a lock screen says who and never what', () => {
  const holes = (v: string | readonly string[]) => (Array.isArray(v) ? v.join(' ') : v as string).match(/\{\w+\}/g)?.sort().join() ?? '';
  for (const [table, name] of [[dayMore, 'dayMore'], [ourDays, 'ourDays']] as const) for (const [l, c] of [['ja', 'JP'], ['ko', 'KR'], ['zh', 'CN'], ['fr', 'FR'], ['it', 'IT'], ['de', 'DE'], ['es', 'ES'], ['es', 'MX'], ['pt', 'BR'], ['pt', 'PT']] as const) { const w = pickUi(table as any, l, c) as Record<string, any>; for (const [k, v] of Object.entries(table.en as Record<string, any>)) { assert.equal(k === 'letterDear0' ? '' : holes(w[k]), k === 'letterDear0' ? '' : holes(v), `${name} ${l}-${c}.${k}`); assert.ok(!/[—•·]/.test([w[k]].flat().join()), `${name} ${l}.${k}`); } assert.notEqual(w[name === 'dayMore' ? 'all' : 'miss'], (table.en as any)[name === 'dayMore' ? 'all' : 'miss']); }
  for (const [l, [title, body]] of Object.entries(LETTER_WORDS)) { assert.ok(title.includes('{name}'), l); assert.ok(!/[{—•·]/.test(body), l); }
});
test('A letter in Belluh doesn’t claim that we couldn’t open it: there its key is kept with it', () => { for (const w of Object.values(ourDays) as any[]) if (w.hold) assert.ok(!/\bus\b|\bnous\b|\bnoi\b|\bwir\b|nosotros|私たち|저희|우리|我们|\bnós\b/.test(w.hold), w.hold); assert.ok(isPlace('ucla')); assert.ok(!isPlace('UCLA') && !isPlace('a/b') && !isPlace('')); });
