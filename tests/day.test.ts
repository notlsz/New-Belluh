// What day are you two on? (docs/day.md): how days are counted up to the last one, what two people have outlasted, what a link carries, and what's said about it in every language
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ahead, apart, bigToday, canBe, dayOn, LAST, left, seconds, today, newYear } from '../src/lib/day/count.ts';
import { ALL, HERE, known, nextUp, outlasted } from '../src/lib/day/things.ts';
import { bothFrom, cameWith, firstOf, inviteLink, isId, letters, openBoth, openQuestion, ownLink, question, questionLink, resultLink, sealBoth, tableId, WHY, type Both } from '../src/lib/day/link.ts';
import { calendar } from '../src/lib/day/ics.ts';
import { dateKey, dayNumber, localDate } from '../src/lib/deck.ts';
import { newKey } from '../src/lib/ask/quiz.ts';
import { OWNS, type Own } from '../src/i18n/locale.ts';
import { pickUi } from '../src/i18n/ui.ts';
import dayUi from '../src/i18n/ui/day.ts';
import thingsUi from '../src/i18n/ui/dayThings.ts';
import frontUi from '../src/i18n/ui/dayFront.ts';
import aheadUi from '../src/i18n/ui/dayAhead.ts';
import everUi from '../src/i18n/ui/ever.ts';
import { dinnerOf, withDayOne, withDinner } from '../src/lib/deck.ts';
import { daysAhead } from '../supabase/functions/_shared/ideas.ts';
import { duoIn, money } from '../supabase/functions/_shared/prices.ts';
import type { Lang, Country } from '../src/i18n/core.ts';

const LANGS: [Lang, Country][] = [['en', 'US'], ['ja', 'JP'], ['ko', 'KR'], ['zh', 'CN'], ['fr', 'FR'], ['it', 'IT'], ['de', 'OTHER'], ['es', 'ES'], ['es', 'MX'], ['pt', 'BR'], ['pt', 'PT']];
const PACKS = Object.fromEntries(await Promise.all(OWNS.map(async id => [id, (await import(`../src/i18n/own/${id}.ts`)).default]))) as Record<Own, any>;
const at = (s: string) => localDate(s)!, now = at('2026-12-29'), long = (a: string, b: string) => Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8))) / 86_400_000) + 1;

test('Day 1 is the day itself, and day 999,999 is where it ends', () => {
  assert.equal(LAST, 999_999); assert.equal(dayNumber(now, now), 1); assert.equal(dayNumber(at('2026-12-28'), now), 2); assert.equal(left(1), 999_998); assert.equal(left(LAST), 0);
  for (const d of ['2026-12-29', '2025-11-14', '2000-02-29', '1987-06-14']) { const one = at(d), last = dayOn(one, LAST); assert.equal(dateKey(dayOn(one, 1)), d); assert.equal(dateKey(dayOn(one, 412)), dateKey(new Date(one.getFullYear(), one.getMonth(), one.getDate() + 411)));
    assert.equal((Date.UTC(last.getFullYear(), last.getMonth(), last.getDate()) - Date.UTC(one.getFullYear(), one.getMonth(), one.getDate())) / 86_400_000, 999_998, d); assert.ok([2737, 2738].includes(last.getFullYear() - one.getFullYear())); }
  assert.equal(dateKey(dayOn(at('2025-11-14'), LAST)), '4763-10-10'); assert.equal(dayOn(at('2025-11-14'), LAST).getDay(), 4, 'a Thursday');
});
test('Two days that aren’t the same one are so many days apart, and cost a second each, a minute at most', () => {
  assert.equal(apart('2025-11-14', '2025-12-31'), 47); assert.equal(apart('2025-12-31', '2025-11-14'), 47); assert.equal(apart('2025-11-14', '2025-11-14'), 0); assert.equal(apart('2024-02-28', '2024-03-01'), 2); assert.equal(apart('no', '2024-03-01'), 0);
  // Across the clocks going forward and back
  assert.equal(apart('2026-03-07', '2026-03-09'), 2); assert.equal(apart('2026-10-31', '2026-11-02'), 2); assert.equal(seconds(47), 47); assert.equal(seconds(4000), 60); assert.equal(seconds(0), 0);
});
test('It’s a day that has been, and nobody’s day 1 is from before anybody was young', () => {
  assert.ok(canBe('2026-12-29', now)); assert.ok(canBe('1951-05-01', now)); for (const no of ['2026-12-30', '1899-01-01', '', 'yesterday', '2026-02-30', '2026-13-01']) assert.ok(!canBe(no, now), no); assert.equal(today(now), '2026-12-29');
});
test('The days worth looking forward to come in order, years and round ones alike', () => {
  const n = (d: string, many = 4) => ahead(at(d), now, many).map(x => (x.years ? `${x.years}y` : x.day));
  assert.deepEqual(n('2026-12-29'), [100, 200, 300, '1y']); assert.deepEqual(n('2025-11-14'), [500, '2y', 1000, '3y']); assert.deepEqual(n('2024-02-29'), ['3y', '4y', '5y', 2000]);
  for (const x of ahead(at('2024-02-29'), now, 12)) if (x.years) assert.ok(['02-28', '02-29'].includes(dateKey(x.on).slice(5)), 'February 29 comes round on the 28th'); for (const x of ahead(at('2025-11-14'), now, 30)) assert.ok(x.on > now && dayNumber(at('2025-11-14'), x.on) === x.day);
  assert.deepEqual(bigToday(at('2025-12-29'), now), { day: 366, years: 1 }); assert.deepEqual(bigToday(at('2026-09-21'), now), { day: 100 }); assert.equal(bigToday(at('2026-12-29'), now), null); assert.equal(bigToday(at('2026-11-01'), now), null);
});

/** The first and the last day of each. Where only the month is known, the longest it can have been. */
const WHEN: Record<string, [string, string]> = {
  games: ['2024-07-26', '2024-08-11'], cup: ['2026-06-11', '2026-07-19'], moon: ['1969-07-16', '1969-07-24'], empire: ['1930-03-17', '1931-05-01'], space: ['1994-01-08', '1995-03-22'], eiffel: ['1887-01-28', '1889-03-31'], sail: ['1519-09-20', '1522-09-06'], gate: ['1933-01-05', '1937-05-27'],
  burj: ['2004-01-06', '2010-01-04'], beatles: ['1962-08-18', '1970-04-10'], pluto: ['2006-01-19', '2015-07-14'], friends: ['1994-09-22', '2004-05-06'], opera: ['1959-03-01', '1973-10-20'], ipod: ['2001-10-23', '2022-05-10'], wall: ['1961-08-13', '1989-11-09'], concorde: ['1969-03-02', '2003-11-26'], halley: ['1986-02-09', '2061-07-28'],
  rushmore: ['1927-10-04', '1941-10-31'], crossrail: ['2009-05-15', '2022-05-24'], bigben: ['2017-08-21', '2022-11-13'], cntower: ['1973-02-06', '1976-06-26'], harbour: ['1923-07-28', '1932-03-19'], rings: ['1999-10-11', '2000-12-22'], ted: ['1995-04-21', '1998-05-01'], probinsyano: ['2015-09-28', '2022-08-12'], kyunki: ['2000-07-03', '2008-11-06'], hzmb: ['2009-12-15', '2018-10-24'],
  petronas: ['1993-03-01', '1999-08-31'], ol3: ['2005-08-12', '2023-04-16'], salonica: ['2006-01-01', '2024-11-30'], vasa: ['1628-08-10', '1628-08-10'], skam: ['2015-09-22', '2017-06-24'], osloopera: ['2003-01-01', '2008-04-12'], matador: ['1978-11-11', '1982-01-02'], noordzuid: ['2003-04-22', '2018-07-22'], belgium: ['2010-06-13', '2011-12-06'], tokyotower: ['1957-06-01', '1958-12-23'], skytree: ['2008-07-14', '2012-02-29'],
  nest: ['2003-12-24', '2008-06-28'], t101: ['1999-07-31', '2004-12-31'], elphi: ['2007-04-02', '2017-01-11'], ber: ['2006-09-05', '2020-10-31'], gotthard: ['1999-11-04', '2016-06-01'], notredame: ['2019-04-15', '2024-12-08'], sole: ['1956-05-19', '1964-10-04'], cuentame: ['2001-09-13', '2023-11-29'], expo92: ['1992-04-20', '1992-10-12'], expo98: ['1998-05-22', '1998-09-30'], avenida: ['2012-03-26', '2012-10-19'],
  betty: ['1999-10-25', '2001-05-08'], bellas: ['1904-10-01', '1934-09-29'], bosphorus: ['1970-02-20', '1973-10-30'], pkin: ['1952-05-02', '1955-07-22'], suez: ['1859-04-25', '1869-11-17'], suramadu: ['2003-08-20', '2009-06-10'], landmark: ['2014-12-13', '2018-07-26'], padma: ['2014-11-26', '2022-06-25'],
};
/** What has no first and last day of its own: a length anybody can look up, or count */
const LENGTH = { tennis: 3, milk: 7, feb: 28, eighty: 80, pumpkin: 120, venus: 225, sun: 365, mars: 687, wait: 1461, saturn: 10760, ns: 731, army: 549, uni: 1400 } as Record<string, number>;
test('What two people have outlasted lasted as long as it says, the first and the last day included', () => {
  const all = [...ALL, ...HERE]; assert.equal(new Set(all.map(t => t.id)).size, all.length); assert.equal(ALL.length, 27);
  for (const t of all) { const w = WHEN[t.id]; assert.equal(t.days, w ? long(...w) : LENGTH[t.id], t.id); assert.ok(readFileSync(new URL(`../public/emoji/big/${[...t.pic].map(c => c.codePointAt(0)!.toString(16)).filter(c => c !== 'fe0f').join('-')}.webp`, import.meta.url)).length > 500, t.pic); }
  assert.deepEqual([...Object.keys(WHEN), ...Object.keys(LENGTH)].sort(), all.map(t => t.id).sort(), 'every one has its days, and none is left over');
});
test('The Empire State Building took 411 days, so it’s outlasted from day 412 on', () => {
  const w = thingsUi.en, names = (n: number, p: string | null = 'US') => outlasted(n, p, w).map(t => t.id); assert.ok(!names(411).includes('empire')); assert.equal(names(412).at(-1), 'empire');
  assert.deepEqual(nextUp(411, 'US', w), { thing: { id: 'empire', pic: '🏙️', days: 411, name: w.all[10] }, days: 1 }); assert.equal(nextUp(412, 'US', w)!.thing.id, 'space'); assert.equal(names(1).length, 0); assert.equal(nextUp(1, 'US', w)!.thing.id, 'tennis'); assert.equal(nextUp(30_000, 'US', w), null);
  assert.ok(names(9000).includes('rushmore')); assert.ok(!names(9000, 'JP').includes('rushmore')); assert.ok(!names(9000, null).includes('rushmore')); const k = known('US', w).map(t => t.days); assert.deepEqual(k, [...k].sort((a, b) => a - b));
});

const M = { n: 'Maya', d: '2025-11-14', w: 'date' as const }, D = { n: 'Dan', d: '2025-12-31', w: null }, ORIGIN = 'https://belluh.com';
test('A question carries the day sealed, and whoever opens it isn’t shown it', async () => {
  const q = await question(M, 'Dan'), url = questionLink(ORIGIN, '/day', q), u = new URL(url); assert.equal(u.pathname + u.search, '/day', 'nothing in front of the # that a server would see'); assert.ok(!decodeURIComponent(url).includes('2025-11-14') && !url.includes('20251114'));
  const came = cameWith(u.hash, now); assert.ok(came?.is === 'question'); if (came?.is !== 'question') return; assert.deepEqual([came.q.from, came.q.to], ['Maya', 'Dan']); assert.deepEqual(await openQuestion(came.q), M); assert.equal(await openQuestion({ ...came.q, key: newKey() }), null, 'not without its key');
});
test('How it came out opens on any phone, and says who was first', async () => {
  const both: Both = { a: M, b: D }, key = newKey(), id = letters(12), url = resultLink(ORIGIN, '/ja/day', { id, key, shut: await sealBoth(both, key) }), came = cameWith(new URL(url).hash, now); assert.ok(url.length < 420, String(url.length)); assert.ok(came?.is === 'result'); if (came?.is !== 'result') return;
  assert.deepEqual(await openBoth(came.shut, came.key), both); assert.equal(firstOf(both), 0); assert.equal(firstOf({ a: D, b: M }), 1); assert.equal(firstOf({ a: M, b: { ...D, d: M.d } }), null);
});
test('An invitation has two names and day 1 on it; their own link only day 1', async () => {
  const owner = letters(32), id = await tableId(owner), key = newKey(), url = inviteLink(ORIGIN, '/day', { id, key, a: 'Maya', b: 'Dan', d: M.d }), came = cameWith(new URL(url).hash, now); assert.match(id, /^[0-9a-f]{24}$/); assert.ok(!url.includes(owner), 'whoever is invited can’t take names off');
  assert.deepEqual(came, { is: 'invitation', i: { id, key, a: 'Maya', b: 'Dan', d: M.d } }); assert.deepEqual(cameWith(new URL(ownLink(ORIGIN, '/day', M.d)).hash, now), { is: 'own', d: M.d });
  // The table is called what the database makes of the same number (day_off, day_keep)
  assert.match(readFileSync(new URL('../supabase/migrations/20270101010000_day.sql', import.meta.url), 'utf8'), /left\(word_hash\(p_key\), 24\)/);
});
test('Whatever else comes is nobody’s', async () => {
  const key = newKey(), ok = `${letters(12)}.${key}.${'a'.repeat(60)}`; for (const h of ['', '#', '#x=1', '#q=', `#q=${ok}`, '#q=1.2.3&n=Maya', `#r=${letters(12)}.${key}`, `#i=zz.${key}&a=A&b=B&d=20251114`, `#i=${'a'.repeat(24)}.${key}&a=A&b=B&d=20301114`, `#i=${'a'.repeat(24)}.${key}&a=A&d=20251114`, '#o=20301231', '#o=2025-11-14', '#o=nope']) assert.equal(cameWith(h, now), null, h);
  assert.equal(bothFrom({ a: M }, now), null); assert.equal(bothFrom({ a: M, b: { n: 'Dan', d: '2030-01-01' } }, now), null); assert.deepEqual(bothFrom({ a: M, b: { n: 'Dan', d: D.d, w: 'hax', more: 1 } }, now), { a: M, b: D }); assert.equal(bothFrom({ a: M, b: { n: 7, d: D.d } }, now), null); assert.ok(isId(letters(12))); assert.ok(!isId('ABCDEF123456')); assert.equal(letters(32).length, 32);
});

test('Their calendar gets ten years of it, and never says whose they are', () => {
  const { file, n } = calendar(at('2025-11-14'), { big: b => (b.years ? `${b.years} years, you two` : `Day ${b.day}`), url: 'https://belluh.com/day#o=20251114' }, now), lines = file.split('\r\n'); assert.ok(n > 12 && n < 40, String(n)); assert.equal(file.match(/BEGIN:VEVENT/g)!.length, n); assert.equal(file.match(/BEGIN:VALARM/g)!.length, 2 * n);
  assert.ok(lines.every(l => new TextEncoder().encode(l).length <= 75)); assert.ok(file.includes('DTSTART;VALUE=DATE:20270328'), 'day 500'); assert.ok(file.includes('SUMMARY:2 years\\, you two')); assert.ok(!/Maya|Dan/.test(file)); assert.equal(lines[0], 'BEGIN:VCALENDAR'); assert.equal(lines.at(-1), '');
  // Whatever a language writes, a line is folded between letters, never inside one
  const ja = calendar(at('2025-11-14'), { big: b => (b.years ? `${b.years}年`.repeat(20) : `${b.day}日目`.repeat(12)), url: 'https://belluh.com/ja/day#o=20251114' }, now).file; assert.ok(ja.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75 && !l.includes('\ufffd')));
});

const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(), flat = (o: any, p = ''): [string, string][] => (typeof o === 'string' ? [[p, o]] : Object.entries(o).flatMap(([k, v]) => flat(v, p ? `${p}.${k}` : k)));
test('Everything it says is said in every language, with the same blanks to fill', () => {
  const en = Object.fromEntries(flat(dayUi.en)), check = (id: string, w: any, need: string[]) => {
    const t = Object.fromEntries(flat(w)); for (const k of need) {
      assert.ok(t[k]?.trim(), `${id}.${k}`); assert.ok(!/[—•·]|[–]/.test(t[k]), `${id}.${k}: ${t[k]}`); const a = holes(en[k]), b = holes(t[k]);
      // A number and its unit, or only the number; years the way a language counts them
      const same = (x: string) => x.replace('{days}', '{n}').replace('{secs}', '{n}').replace('{years}', '{n}'); assert.equal(same(b), same(a), `${id}.${k}: ${t[k]}`);
    }
  };
  for (const [l, c] of LANGS) { const w = pickUi(dayUi, l, c); check(`${l}-${c}`, w, Object.keys(en)); if (l !== 'en') for (const k of ['ask', 'than', 'unheard', 'end', 'dinnerB', 'safe'] as const) assert.notEqual(w[k], dayUi.en[k], `${l}.${k} is still English`); }
  const FROM_GAME = ['docTitle', 'post', 'posting', 'saved', 'keep', 'copied', 'copiedAll', 'you', 'them', 'trouble']; for (const id of OWNS) { check(id, PACKS[id].day, Object.keys(en).filter(k => !FROM_GAME.includes(k))); for (const k of ['post', 'posting', 'saved', 'keepGo', 'copied', 'copiedAll', 'yourName', 'them', 'failed']) assert.ok(PACKS[id].word[k], `${id}.word.${k}`); }
  assert.deepEqual(Object.keys(dayUi.en.why), [...WHY]); assert.equal(dayUi.en.things.length, 12);
});
test('Everything they’ve outlasted has a name in every language, and what’s only known somewhere is only told there', () => {
  const ids = new Set(HERE.map(t => t.id)), check = (id: string, w: { all: string[]; here: string }) => { assert.equal(w.all.length, ALL.length, id); assert.equal(new Set(w.all).size, w.all.length, id); for (const t of w.all) assert.ok(t && !/[—•·]/.test(t), `${id}: ${t}`); for (const x of w.here.split('|').filter(Boolean)) { const [k, v, more] = x.split(':'); assert.ok(ids.has(k) && v?.trim() && more === undefined && !/[—•·]/.test(v), `${id}: ${x}`); } };
  for (const [l, c] of LANGS) check(`${l}-${c}`, pickUi(thingsUi, l, c) as any); for (const id of OWNS) check(id, PACKS[id].things); const told = new Set([...Object.values(thingsUi).map((t: any) => t.here ?? ''), ...OWNS.map(id => PACKS[id].things.here)].flatMap(h => h.split('|').map((x: string) => x.split(':')[0])));
  // Somebody who reads Japanese in New York isn't told about Mount Rushmore in English in the middle of it
  assert.ok(!known('US', pickUi(thingsUi, 'ja', 'JP') as any).some(t => /rushmore/i.test(t.name))); assert.ok(known('JP', pickUi(thingsUi, 'ja', 'JP') as any).some(t => t.id === 'tokyotower')); for (const id of ids) assert.ok(told.has(id), `${id} is told in no language`);
});
test('Where a kiss isn’t talked about, nothing here brings one up', () => {
  for (const [id, word] of [['ar', /قبل[ةت]|قُبل/], ['id', /cium/i], ['ms', /cium/i], ['bn', /চুমু/], ['hi', /पप्पी|चुंबन/]] as const) for (const [k, v] of flat(PACKS[id].day)) assert.ok(!word.test(v), `${id}.${k}: ${v}`);
});
test('What the links and the guests are kept in is only what the page promises', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20270101010000_day.sql', import.meta.url), 'utf8'); for (const t of ['day_answers', 'day_tables', 'day_guests']) { assert.ok(sql.includes(`alter table public.${t} enable row level security`), t); } assert.match(sql, /revoke all on public\.day_answers, public\.day_tables, public\.day_guests from anon, authenticated/);
  assert.match(readFileSync(new URL('../supabase/functions/_shared/words.ts', import.meta.url), 'utf8'), /day_sweep/, 'and it’s swept');
});

test('The front page asks it in the same words, and says from which day to which', () => {
  for (const [l, c] of LANGS) { const a = pickUi(frontUi, l, c), b = pickUi(dayUi, l, c); for (const k of ['ask', 'askB', 'when', 'go', 'no'] as const) assert.equal(a[k], b[k], `${l}-${c}.${k}`); assert.equal(holes(a.what), '{a},{b}', l); if (l !== 'en') assert.notEqual(a.what, frontUi.en.what); }
});
test('What’s on a day that’s coming, and what keeping it costs, is said in every language', () => {
  for (const [t, name] of [[aheadUi, 'ahead'], [everUi, 'ever']] as const) for (const [l, c] of LANGS) { const w = pickUi(t as any, l, c) as Record<string, string>; for (const [k, v] of Object.entries(t.en as Record<string, string>)) { assert.ok(w[k]?.trim(), `${name}.${l}.${k}`); assert.equal(holes(w[k]), holes(v), `${name}.${l}-${c}.${k}`); assert.ok(!/[—•·]/.test(w[k]), `${name}.${l}.${k}`); if (l !== 'en') assert.notEqual(w[k], v, `${name}.${l}.${k} is still English`); } }
});
test('Their birthdays and the days couples there keep come in order, one a day, their own first', () => {
  const occ = (label: string, kind: string, month: number, day: number, year: number | null = null) => ({ label, kind, month, day, year, repeats_yearly: true }), d = daysAhead({ country: 'US', occasions: [occ('Dan’s birthday', 'birthday', 1, 10), occ('Our anniversary', 'anniversary', 2, 14, 2020), occ('Dentist', 'other', 1, 5), occ('Lea’s birthday', 'birthday', 9, 1)] }, { y: 2026, m: 12, d: 29 });
  assert.deepEqual(d.map(x => [x.on, x.kind === 'occasion' ? x.label : x.name]), [['2026-12-31', "New Year's Eve"], ['2027-01-10', 'Dan’s birthday'], ['2027-02-14', 'Our anniversary']]); assert.ok(daysAhead({ country: 'JP', occasions: [] }, { y: 2026, m: 12, d: 29 }).some(x => x.kind === 'love_day' && x.local === 'ホワイトデー')); assert.deepEqual(daysAhead({ country: 'ZZ', occasions: [] }, { y: 2026, m: 12, d: 29 }), []);
});
test('Their table is kept with their dates, and neither pushes the other out', () => {
  const t = { owner: letters(32), key: newKey() }, facts = withDinner(withDayOne('{"firstKiss":"2025-12-01"}', at('2025-11-14')), t); assert.deepEqual(dinnerOf(facts), t); assert.deepEqual(dinnerOf(withDayOne(facts, at('2025-11-15'))), t); assert.equal(JSON.parse(facts).firstKiss, '2025-12-01'); for (const no of [null, '', 'x', '{}', '{"dinner":{"owner":"a","key":"b"}}', '{"dinner":7}']) assert.equal(dinnerOf(no), null);
});
test('Once, until day 999,999, costs about what twelve months do, and says a coin a day only where it’s exactly that', () => {
  const day = (c: string) => { const p = duoIn(c); return p.aDay === null ? null : money(p.aDay, p.currency, 'en-US'); }; assert.deepEqual([duoIn('US').ever, day('US')], [365, '$1']); assert.equal(day('JP'), '¥100'); assert.equal(day('KR'), '₩1,000'); assert.equal(day('GB'), null); assert.equal(duoIn('ZZ').ever, 365);
  for (const c of 'US CA GB IE AU NZ FR DE ES IT PT NL BE AT FI GR CH NO SE DK PL CZ HU RO TR JP KR HK TW SG MY TH ID VN IN AE SA IL EG KZ ZA MX BR CL CO PE PH BD NG KE'.split(' ')) { const p = duoIn(c); assert.equal(p.country, c, c); assert.ok(p.ever >= 10 * p.month && p.ever <= 13.6 * p.month && p.ever > p.year * 1.6, `${c}: ${p.ever} beside ${p.month} a month`); if (p.aDay !== null) assert.equal(p.aDay * 365, p.ever, c); }
});
test('In the week of New Year’s Eve it says which day the new year begins on, and not a day longer', () => {
  const one = new Date(2025, 10, 14), at = (m: number, d: number, y = 2026) => newYear(one, new Date(y, m, d, 21)); assert.deepEqual([at(11, 25), at(0, 2, 2027), at(5, 30)], [null, null, null]); for (const [m, d, y] of [[11, 26, 2026], [11, 31, 2026], [0, 1, 2027]]) { const e = at(m, d, y)!; assert.equal(e.n, 414); assert.equal(e.on.getFullYear(), 2027); }
  assert.equal(newYear(new Date(2026, 11, 31), new Date(2026, 11, 31, 12))!.n, 2, 'also when it only started today');
});
