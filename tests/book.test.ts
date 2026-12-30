// The guest book that opens over a lifetime (docs/day.md, "The book"): node --experimental-strip-types --test tests/book.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { newKey } from '../src/lib/ask/quiz.ts';
import { between, daysOf, eveOf, getsThere, isOpen, LONG, longest, namesOf, numberAt, openLine, openWho, road, sealLine, sealWho, standing, whoFrom, type Entry } from '../src/lib/day/book.ts';
import { bookLink, cameWith, inviteLink, letters, tableId } from '../src/lib/day/link.ts';
import { linesCalendar } from '../src/lib/day/ics.ts';
import { localDate } from '../src/lib/deck.ts';
import dayBook from '../src/i18n/ui/dayBook.ts';
import wedding from '../src/i18n/ui/wedding.ts';

const now = new Date(2026, 11, 30, 12), ORIGIN = 'https://belluh.com', e = (n: number, days: number | null, x: Partial<Entry> = {}): Entry => ({ n, days, on: null, read: false, who: { a: `A${n}`, ...(days ? { b: `B${n}` } : {}) }, ...x });

test('A line opens on the day the two of them get to where whoever wrote it is', () => {
  // Day 412 today; a couple on day 413 is read tomorrow, one on day 20,723 in 2082
  assert.equal(getsThere('2025-11-14', 413, now), '2026-12-31'); assert.equal(getsThere('2025-11-14', 20_723, now), '2082-08-09'); assert.equal(daysOf({ a: 'A', b: 'B', d: '2025-11-14' }, now), 412);
  for (const n of [412, 411, 1, null]) assert.equal(getsThere('2025-11-14', n, now), null, 'whoever isn’t ahead of them gets a morning, and the server knows which is free');
  // Somebody whose other half has died still writes for the two of them, with the days it was
  assert.equal(daysOf({ a: 'Nana', b: 'Joe', d: '1962-06-02', u: '2019-03-01' }, now), daysOf({ a: 'Nana', b: 'Joe', d: '1962-06-02', u: '2019-03-01' }, new Date(2030, 0, 1)));
});
test('Whoever writes is one name, or two and a day, whatever arrives', () => {
  assert.deepEqual(whoFrom({ a: 'Nana', b: 'Joe', d: '1970-04-04', x: 1 }, now), { a: 'Nana', b: 'Joe', d: '1970-04-04' }); assert.deepEqual(whoFrom({ a: 'Leo' }, now), { a: 'Leo' }); assert.deepEqual(whoFrom({ a: 'Ana', b: 'Sofia', d: '2031-01-01' }, now), { a: 'Ana', b: 'Sofia' }, 'a day still to come isn’t one');
  for (const x of [null, {}, { b: 'Joe' }, { a: 7 }, 'Leo', { a: '   ' }]) assert.equal(whoFrom(x, now), null); assert.deepEqual(whoFrom({ a: 'N', b: 'J', d: '1970-04-04', u: '1960-01-01' }, now), { a: 'N', b: 'J', d: '1970-04-04' }); assert.equal(namesOf({ a: 'Nana', b: 'Joe' }), 'Nana & Joe'); assert.equal(namesOf({ a: 'Leo' }), 'Leo');
});
test('The server gets nothing it could read, and a line can’t be taken for a name', async () => {
  const key = newKey(), who = await sealWho({ a: 'Nana', b: 'Joe', d: '1970-04-04' }, key), line = await sealLine('Let the other one sleep.', key); assert.ok(!/Nana|Joe|sleep/.test(who + line)); assert.match(who + line, /^[\w-]+$/); assert.ok(who.length >= 40 && who.length <= 520); assert.ok(line.length >= 40);
  assert.deepEqual(await openWho(who, key, now), { a: 'Nana', b: 'Joe', d: '1970-04-04' }); assert.equal(await openLine(line, key), 'Let the other one sleep.'); assert.equal(await openLine(who, key), null); assert.equal(await openWho(line, key, now), null); assert.equal(await openLine(line, newKey()), null);
  const long = await sealLine('字'.repeat(900), key); assert.ok(long.length <= 4000, 'what the database takes'); assert.equal((await openLine(long, key))!.length, LONG);
});
test('Its link says whose it is, and only the two of them’s has their number in it', async () => {
  const owner = letters(32), id = await tableId(owner), b = { id, key: newKey(), a: 'Maya', b: 'Dan', d: '2025-11-14' }, url = bookLink(ORIGIN, '/day', b), at = (u: string) => cameWith(new URL(u).hash, now);
  assert.ok(!url.includes(owner)); assert.ok(url.length < 130, 'a code on a table has to be read from across it'); assert.equal(new URL(url).search, ''); assert.deepEqual(at(url), { is: 'book', b }); assert.deepEqual(at(bookLink(ORIGIN, '/day', b, { owner })), { is: 'book', b, owner }); assert.deepEqual(at(bookLink(ORIGIN, '/day', b, { room: true })), { is: 'book', b, room: true });
  assert.ok(!bookLink(ORIGIN, '/day', b, { room: true }).includes(owner), 'the computer in the room can’t open anything'); assert.equal(at(url.replace('d=20251114', 'd=20301114')), null); assert.equal(at(url.replace(/x=Maya/, 'x=')), null);
  // An invitation has a b, too, and is still an invitation
  assert.equal(at(inviteLink(ORIGIN, '/day', { id, key: b.key, a: 'Maya', b: 'Dan', d: b.d }))!.is, 'invitation');
});
test('The way ahead: what’s open first, then by its day, then names only, then what’s been read', () => {
  const all = [e(1, 20_723, { on: '2082-08-09' }), e(2, null, { on: '2026-12-30' }), e(3, 6100), e(4, null, { on: '2026-12-31' }), e(5, 500, { on: '2026-12-01', read: true }), e(6, 600, { on: '2026-12-20', read: true })];
  assert.deepEqual(road(all, false, now).map(x => x.n), [2, 4, 1, 3, 6, 5]); assert.equal(isOpen(all[0], false, now), false); assert.equal(isOpen(all[0], true, now), true, 'once every seal is broken'); assert.equal(isOpen(all[2], true, now), false, 'nothing was written'); assert.deepEqual(road(all, true, now).slice(0, 3).map(x => x.n), [2, 4, 1]);
  assert.deepEqual(longest(all).map(x => x.n).slice(0, 2), [1, 3]); assert.equal(between(all), 20_723 + 6100 + 500 + 600);
});
test('Until two are left standing', () => {
  const all = [e(1, 412), e(2, 20_723), e(3, 6100), e(4, null), e(5, 90), e(6, 6100), e(7, 25_000, { who: { a: 'N', b: 'J', d: '1950-01-01', u: '2018-01-01' } })], s = standing(all);
  assert.deepEqual(s.falls.map(x => x.n), [5, 1, 3, 6]); assert.equal(s.falls[2].at, s.falls[3].at, 'whoever’s on the same day sits down together'); assert.deepEqual(s.last.map(x => x.n), [2], 'nobody who’s there without their other half is made to stand up');
  // The number is never past somebody who's still standing, never goes back, and ends on the last two's own
  let was = 0; for (let ms = 0; ms <= s.ms + 500; ms += 7) { const n = numberAt(ms, s); assert.ok(n >= was, `${ms}`); was = n; for (const x of s.falls) if (ms < x.at) assert.ok(n <= x.days, `${n} at ${ms}`); } assert.equal(was, 20_723);
  // A room of two hundred is over in under a minute, and one couple alone is, too
  const many = standing(Array.from({ length: 200 }, (_, i) => e(i + 1, 100 + i * 137))); assert.ok(many.ms > 12_000 && many.ms < 75_000, `${many.ms}`); const one = standing([e(1, 50)]); assert.deepEqual(one.falls, []); assert.equal(numberAt(one.ms, one), 50); assert.equal(standing([]).ms, 0); assert.equal(numberAt(0, standing([])), 1);
});
test('On New Year’s Eve the room counts the last ten seconds, once a second, and has the year', () => {
  const at = (h: number, m: number, s: number, ms = 0) => eveOf(new Date(2026, 11, 31, h, m, s, ms)); assert.equal(at(12, 0, 0).at, null); assert.equal(at(12, 0, 0).next, 3_600_000, 'it looks again every hour, whatever a computer does with a long wait'); assert.equal(at(23, 59, 40).next, 10_000); let t = +new Date(2026, 11, 31, 23, 59, 30); const seen: (number | null)[] = [];
  for (let i = 0; i < 14; i++) { const e = eveOf(new Date(t)); if (seen[seen.length - 1] !== e.at) seen.push(e.at); assert.ok(e.next > 0 && e.next <= 3_600_000); t += e.next; } assert.deepEqual(seen, [null, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, null]); assert.equal(eveOf(new Date(2027, 5, 30, 23, 59, 55)).at, null, 'only that night');
});
test('Every line is in their own calendar on its day, however far off', () => {
  const f = linesCalendar([{ id: 'x-1', on: localDate('2082-08-09')!, title: 'From Nana & Joe' }, { id: 'x-2', on: localDate('2026-12-31')!, title: 'From Leo' }], 'https://belluh.com/day#g=1', now); assert.equal((f.match(/BEGIN:VEVENT/g) ?? []).length, 2); assert.match(f, /DTSTART;VALUE=DATE:20820809/); assert.equal(new Set(f.match(/^UID:.*$/gm)).size, 2); for (const l of f.split('\r\n')) assert.ok(new TextEncoder().encode(l).length <= 75);
});
test('It’s said in all 28 languages, whole, and says nothing it shouldn’t', async () => {
  const own = await Promise.all(readdirSync(new URL('../src/i18n/own', import.meta.url)).filter(f => f.endsWith('.ts')).map(async f => [f.slice(0, -3), (await import(`../src/i18n/own/${f}`)).default] as const)), holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
  assert.equal(own.length, 17); const books: [string, any][] = [...Object.entries(dayBook), ...own.map(([id, w]) => [id, w.book] as [string, any])], pages: [string, any][] = [...Object.entries(wedding), ...own.map(([id, w]) => [id, w.wedding] as [string, any])];
  for (const [table, en] of [[books, dayBook.en], [pages, wedding.en]] as const) for (const [id, w] of table as [string, any][]) {
    const variant = id === 'es-MX' || id === 'pt-PT'; if (!variant) assert.deepEqual(Object.keys(en).filter(k => !(k in w)), [], id);
    for (const [k, v] of Object.entries(w)) { assert.ok(k in en, `${id} ${k}`); const all = [v].flat(3) as string[]; assert.equal(all.length, [(en as any)[k]].flat(3).length, `${id} ${k}`); for (const s of all) { assert.ok(s.trim(), `${id} ${k}`); assert.doesNotMatch(s, /[—•·]/, `${id} ${k}`); } if (typeof v === 'string') assert.equal(holes(v), holes((en as any)[k]), `${id} ${k}`); }
  }
  for (const [id, w] of pages) { const pairs = w.pairs?.split('|'); if (pairs) { assert.equal(pairs.length, 9, id); assert.equal(new Set(pairs).size, 9, id); for (const p of pairs) assert.equal(p.split(' & ').length, 2, `${id} ${p}`); } }
  // Nobody is a bride or a groom, and nothing here brings up a kiss
  for (const [, w] of pages) assert.doesNotMatch(JSON.stringify(w), /\b(bride|groom|husband|wife|kiss|mari[ée]e?s?\b|novi[oa]s?|spos[oa]\b|Braut|Bräutigam)/i);
});
