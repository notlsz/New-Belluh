// Don't say it (docs/dont-say-it.md): which word it is on which day and when that day ends, that no word is one somebody needs, that nothing we write
// says the word itself, who owes what, what a stranger could put in a link, how kisses fall, and that every language has all of it.
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clock, colorOf, COLORS, dayIn, endOf, NEVER, needed, numberOf, plus, START, wordOf, type Entry, type List } from '../src/lib/word/day.ts';
import { apart, cardFrom, counts, dayNow, inOn, LINE, lastDay, lineFrom, owed, ranked, rawFrom, said, seatFrom, type Slip, type Table } from '../src/lib/word/table.ts';
import { blocks, finds, hush, linesOf, pieces, result, SQUARE } from '../src/lib/word/say.ts';
import { Heap } from '../src/lib/word/heap.ts';
import { nextLook } from '../src/lib/word/api.ts';
import { quoteFrom } from '../src/lib/quote.ts';
import { deckOf } from '../src/lib/deck.ts';
import { walkOf } from '../src/lib/draw/walk.ts';
import { WORD_PUSH, wordPush } from '../supabase/functions/_shared/wordpush.ts';
import { pickUi } from '../src/i18n/ui.ts';
import words from '../src/i18n/ui/word.ts';
import front from '../src/i18n/ui/wordFront.ts';

const LANGS = [['en', 'US'], ['ja', 'JP'], ['ko', 'KR'], ['zh', 'CN'], ['fr', 'FR'], ['it', 'IT'], ['de', 'DE'], ['es', 'ES'], ['es', 'MX'], ['pt', 'BR'], ['pt', 'PT']] as const, IDS = ['en', 'ja', 'ko', 'zh', 'fr', 'it', 'de', 'es', 'es-MX', 'pt', 'pt-PT'];
/** Every list there is: the eleven languages Belluh is written in, what's said in other places that speak one of them, and the seventeen only the game speaks */
const ALL = readdirSync(new URL('../src/lib/word/lists', import.meta.url)).map(x => x.replace(/\.ts$/, '')).sort(), LISTS: Record<string, List> = Object.fromEntries(await Promise.all(ALL.map(async id => [id, (await import(`../src/lib/word/lists/${id}.ts`)).default])));
const slots = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join(), every = (l: List): [string, Entry][] => [...Object.entries(l.dated), ...l.words.map((w, i) => [`word ${i + 1}`, w] as [string, Entry])];

test('everybody who reads a language has the same word on a day, and another one the next', () => {
  assert.equal(numberOf(START), 1); assert.equal(numberOf('2026-12-31'), 6); assert.equal(plus('2027-02-28', 1), '2027-03-01'); assert.equal(plus('2026-12-31', 1), '2027-01-01');
  for (const [id, l] of Object.entries(LISTS)) {
    let d = START, was = ''; const seen = new Set<string>(); for (let i = 0; i < 800; i++) { const w = wordOf(l, d)[0]; assert.notEqual(w, was, `${id} ${d}`); assert.notEqual(colorOf(d), colorOf(plus(d, -1))); if (i < l.words.length && !l.dated[d] && !l.dated[d.slice(5)]) { assert.ok(!seen.has(w), `${id} ${w} twice before it has gone round`); seen.add(w); } was = w; d = plus(d, 1); }
    assert.ok(wordOf(l, '2026-12-25')); assert.ok(wordOf(l, '2020-01-01'));
  }
  assert.equal(new Set(COLORS).size, COLORS.length);
});
test('it ends at midnight where it’s played, also on the days the clocks change', () => {
  assert.equal(new Date(endOf('2026-12-31', 'America/New_York')).toISOString(), '2027-01-01T05:00:00.000Z'); assert.equal(new Date(endOf('2026-12-31', 'Asia/Tokyo')).toISOString(), '2026-12-31T15:00:00.000Z'); assert.equal(new Date(endOf('2026-12-31', 'Asia/Kolkata')).toISOString(), '2026-12-31T18:30:00.000Z');
  for (const tz of ['America/New_York', 'Europe/Paris', 'Australia/Sydney', 'America/Sao_Paulo', 'Asia/Seoul', 'Pacific/Auckland', 'America/Santiago', 'Europe/Lisbon', 'UTC']) for (let d = '2026-10-01', i = 0; i < 260; i++, d = plus(d, 1)) { const e = endOf(d, tz); assert.equal(dayIn(tz, e - 1000), d, `${tz} ${d}`); assert.equal(dayIn(tz, e + 1000), plus(d, 1), `${tz} ${d}`); }
  assert.equal(clock(15_129_000), '4:12:09'); assert.equal(clock(729_000), '12:09'); assert.equal(clock(9_000), '0:09'); assert.equal(clock(-5), '0:00'); assert.ok(endOf('2026-12-31', 'Mars/Base') > 0);
});
test('no word is one somebody needs, and nobody can ban one of those for somebody else', () => {
  for (const [id, l] of Object.entries(LISTS)) for (const [at, [w]] of every(l)) assert.ok(!needed(w, id), `${id} ${at}: ${w}`);
  for (const w of ['no', 'No!', 'STOP', 'help', 'don’t', "don't", 'やめて', '싫어', '不要', 'Arrête', 'Hilfe', 'ayuda', 'socorro', 'não', ' Stop. ']) assert.ok(needed(w), w); for (const w of ['babe', 'bro', 'honestly', 'なるほど', '근데']) assert.ok(!needed(w), w); assert.ok(NEVER.length > 100);
  // Nor inside something longer. "No worries" may be banned, though: "no" is still there to be said.
  for (const w of ['please stop', 'Stop it!', 'help me', 'もうやめてよ', '我害怕了', '너무 아파', 'arrête ça', 'ça suffit', 'adesso basta', 'bitte hilfe', 'para ya', 'agora não', 'not tonight']) assert.ok(needed(w), w);
  for (const w of ['no worries', 'fair enough', 'yes queen', 'はいはい', '别闹', 'non mais', 'e basta', 'ja genau', 'para nada', 'pois não', 'helpful', '아파트']) assert.ok(!needed(w), w);
});
/** Where the 14th of February isn't everybody's */
const QUIET = ['ar', 'ms', 'id', 'bn'];
test('every word has a line and two baits, and none of them says it', () => {
  for (const [id, l] of Object.entries(LISTS)) {
    assert.ok(l.words.length >= 30 && l.words.length <= 60 && (!IDS.includes(id) || l.words.length === 60), `${id}: ${l.words.length} words`); assert.ok(l.dated['12-31'], `${id} has a word for New Year’s Eve`); assert.ok(l.dated['02-14'] || l.dated['06-12'] || QUIET.includes(id), `${id} has one for the day of lovers`);
    for (const [at, e] of every(l)) {
      const [w, line, a, b] = e, say = `${id} ${at} “${w}”`; assert.equal(e.length, 4, say); assert.ok(w === w.trim() && w.length > 0 && [...w].length <= (SQUARE.test(w) ? 9 : 22), say); assert.notEqual(a, b, say);
      for (const x of [line, a, b]) { assert.ok(x.trim().length > 1 && x.length <= 90, `${say}: ${x}`); assert.equal(finds(x, w).length, 0, `${say} is said in: ${x}`); assert.ok(!/[—•·]|--/.test(x), `${say}: ${x}`); }
    }
  }
});
test('the word is found where it was said, and only there', () => {
  assert.deepEqual(finds('I’m fine. Everything is FINE!', 'fine').length, 2); assert.equal(finds('refined, finely tuned', 'fine').length, 1); assert.equal(finds('It’s final', 'fine').length, 0); assert.equal(finds('Press the button', 'but').length, 0); assert.equal(finds('But why, but how', 'but').length, 2);
  assert.equal(finds("don't know, don’t know, dont know", 'don’t know').length, 3); assert.equal(finds('five   minutes', 'five minutes').length, 1); assert.equal(finds('大丈夫、大丈夫だって', '大丈夫').length, 2); assert.equal(finds('괜찮아 진짜 괜찮아요', '괜찮아').length, 2); assert.equal(finds('Ça va, ÇA VA', 'ça va').length, 2); assert.equal(finds('x', '').length, 0); assert.equal(finds('a.c abc', 'a.c').length, 1);
  assert.deepEqual(pieces('I’m fine, ok', 'fine'), [{ text: 'I’m ', hot: false }, { text: 'fine', hot: true }, { text: ', ok', hot: false }]); assert.equal(blocks('five minutes'), '████ ███████'); assert.equal(hush('I’m fine', 'fine'), 'I’m ████');
});
test('what’s posted says how it went and never about what', () => {
  for (const [id, l] of Object.entries(LISTS)) for (const [at, [w]] of every(l)) { const t = result('Day 3', w, [{ name: 'Maya', n: 2 }, { name: 'Sam', n: 0 }, { name: 'Jo', n: 40 }], '💋', 'belluh.com/word'); assert.equal(finds(t, w).length, 0, `${id} ${at} ${w}`); assert.ok(t.includes('Maya 💋💋') && t.includes('Sam 😇') && t.includes('×40')); }
  assert.ok(!result('Day 3', 'fine', [{ name: '', n: 2 }], '🤐', 'x').split('\n').some(x => x !== x.trim()));
});
test('a word stands on the lines that make it largest', () => {
  const ems = (s: string) => [...s].length * .5; assert.deepEqual(linesOf('fine', ems, ['fine'], .5), ['fine']); assert.deepEqual(linesOf('on my way', ems, ['on ', 'my ', 'way'], .7), ['on my', 'way']); assert.equal(linesOf('on my way', ems, ['on ', 'my ', 'way'], .1).length, 1); assert.equal(linesOf('多喝热水', s => [...s].length, ['多喝', '热水'], .6).join('|'), '多喝|热水');
});

const slip = (k: string, day: string, who: number, more: Partial<Slip> = {}): Slip => ({ k, day, who, by: 1, quote: '', plea: null, at: Date.parse(`${day}T20:00:00Z`), ...more });
const table = (slips: Slip[], more: Partial<Table> = {}): Table => ({ two: true, list: 'en', tz: 'UTC', from: '2026-12-26', cost: 0, seats: [{ n: 1, name: 'Maya', looked: Date.parse('2026-12-27T09:00:00Z') }, { n: 2, name: 'Sam', looked: Date.parse('2026-12-26T09:00:00Z') }], slips, me: 1, own: true, ...more });
test('what doesn’t count is out of every sum, and what’s paid isn’t owed', () => {
  const t = table([slip('1', '2026-12-26', 2), slip('2', '2026-12-26', 2, { plea: 'not' }), slip('3', '2026-12-26', 2, { plea: 'paid' }), slip('4', '2026-12-27', 1, { plea: 'fair' })]);
  assert.equal(said(t, 2).length, 2); assert.equal(said(t, 2, '2026-12-27').length, 0); assert.deepEqual(t.slips.map(owed), [true, false, false, true]); assert.deepEqual(t.slips.map(counts), [true, false, true, true]);
  assert.deepEqual(ranked(t, '2026-12-26').map(r => [r.seat.name, r.n]), [['Sam', 2], ['Maya', 0]]); assert.deepEqual(ranked(t, '2026-12-28').map(r => r.seat.name), ['Maya', 'Sam']);
});
test('it only counts once somebody has seen the day’s word, and yesterday is shown to whoever played it', () => {
  const t = table([slip('1', '2026-12-26', 2)]); assert.ok(inOn(t.seats[0], '2026-12-27', 'UTC')); assert.ok(!inOn(t.seats[1], '2026-12-27', 'UTC')); assert.ok(inOn({ ...t.seats[1], on: true }, '2026-12-27', 'UTC')); assert.ok(!inOn({ ...t.seats[0], on: false }, '2026-12-27', 'UTC'));
  assert.equal(lastDay(t, '2026-12-27'), '2026-12-26'); assert.equal(lastDay(t, '2026-12-26'), null); assert.equal(lastDay({ ...t, seats: [{ n: 1, name: 'Maya', looked: null }, t.seats[1]] }, '2026-12-27'), null, 'nobody who’s only just sat down looks back');
  assert.equal(dayNow({ tz: 'UTC', from: '2026-12-31' }, Date.parse('2026-12-29T10:00:00Z')), null); assert.equal(dayNow({ tz: 'Asia/Tokyo', from: '2026-12-31' }, Date.parse('2026-12-30T16:00:00Z')), '2026-12-31');
  assert.deepEqual(apart(['Sam', 'Jo', 'sam', 'Sam']), ['Sam', 'Jo', 'sam 2', 'Sam 3']);
});
test('what comes through a link is read as if a stranger had written it', () => {
  for (const x of [null, 1, 'x', {}, { a: '' }, { a: 5 }, { m: 'Sam' }]) assert.equal(cardFrom(x), null); assert.deepEqual(cardFrom({ a: 'Maya', m: 'Sam', c: 2 }), { a: 'Maya', m: 'Sam', c: 2 }); assert.equal(cardFrom({ a: 'Maya', c: 99 })!.c, 0); assert.ok(!cardFrom({ a: '<b>x', c: 1 })?.a.includes('<'));
  assert.equal(seatFrom({ n: 7 }), ''); assert.equal(lineFrom({ q: 'a\n\n b' }), 'a b'); assert.ok([...lineFrom({ q: 'x'.repeat(400) })].length <= LINE + 1); assert.equal(lineFrom(null), ''); assert.ok(!/https?:|www\./.test(quoteFrom('see https://evil.example/x now', LINE)));
  for (const x of [null, {}, { card: 'x', day: 'nope', seats: [] }, { card: 'x', day: '2026-12-26' }, 'x']) assert.equal(rawFrom(x), null);
  const r = rawFrom({ rev: 3, now: 5, two: true, card: 'x', lang: 'en', tz: 'UTC', day: '2026-12-26', seats: [{ n: 1, name: 'a', looked: '12' }, { n: 'x' }, null], slips: [{ k: 1, day: '2026-12-26', who: 1, by: 2, at: 9 }, { k: 'z' }, null] })!; assert.equal(r.seats.length, 1); assert.equal(r.slips.length, 1); assert.equal(r.seats[0].looked, 12); assert.equal(r.slips[0].quote, null);
});
test('kisses fall, lie still, and stay on their side', () => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [w, h] of [[150, 90], [190, 200], [330, 260], [1020, 700]]) for (const n of [1, 3, 9, 24, 60]) { const x = new Heap(w, h); x.put(Array.from({ length: n }, (_, i) => String(i)), rnd); let steps = 0; while (steps < 1500 && x.step()) steps++; assert.ok(steps < 1500, `${n} in ${w}×${h} still moving`); for (const b of x.balls) assert.ok(b.x > b.r * .8 && b.x < w - b.r * .8 && b.y < h - b.r * .8 && Number.isFinite(b.y), `${n} in ${w}×${h}: ${b.x.toFixed()},${b.y.toFixed()} r ${b.r.toFixed()}`); }
  const x = new Heap(200, 200); x.put(['a', 'b', 'c'], rnd); x.settle(); x.put(['a', 'c'], rnd); x.settle(); assert.deepEqual(x.balls.map(b => b.id).sort(), ['a', 'c']); const a = x.balls[0]; assert.equal(x.at(a.x, a.y)?.id, a.id); assert.equal(x.at(-500, -500), null); x.resize(100, 120); x.settle(); assert.ok(x.balls.every(b => b.x < 100 && b.y < 120));
});
test('a phone that’s only lying there hardly asks the server anything', () => { assert.ok(nextLook(0, false) < 5000); assert.ok(nextLook(600_000, false) >= 15_000); assert.ok(nextLook(7_200_000, false) >= 40_000); assert.equal(nextLook(7_200_000, true), 3000); });
test('in Belluh it’s dealt first, and what they said hangs in the museum', () => {
  const d = deckOf([{ kind: 'question', id: 'q' }, { kind: 'drawn', id: 'd' }, { kind: 'word', id: 'word:2026-12-26' }, { kind: 'reply', id: 'r' }], { has: () => false, today: [] }); assert.equal(d[0].kind, 'word');
  const { stops } = walkOf([], [{ id: 'said:2026-12-26', day: '2026-12-26', text: 'I’m fine', photo: null, who: 'Sam', at: 1, said: 'fine', times: 3 }], '2026-12-27', 270, 0, true); assert.equal(stops.filter(s => s.kind === 'line').length, 1);
});
test('every language has every word of it, with the same places to fill in', () => {
  const en: any = pickUi(words, 'en', 'US'), fe: any = pickUi(front, 'en', 'US'), flat = (x: any): string[] => (typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(flat) : Object.values(x).flatMap(flat));
  for (const [l, c] of LANGS) for (const [table, base] of [[pickUi(words, l, c) as any, en], [pickUi(front, l, c) as any, fe]]) {
    for (const k of Object.keys(base)) { assert.ok(table[k] !== undefined && table[k] !== '', `${l}-${c} ${k}`); const a = flat(base[k]), b = flat(table[k]); assert.equal(b.length, a.length, `${l}-${c} ${k}`); a.forEach((x, i) => assert.equal(slots(b[i]), slots(x), `${l}-${c} ${k}: ${b[i]}`)); if (l !== 'en') assert.ok(b.some((x, i) => x !== a[i]) || k === 'veto', `${l}-${c} ${k} is still English`); }
    for (const x of flat(table)) assert.ok(!/[—•·]/.test(x), `${l}-${c}: ${x}`);
  }
  // On the lock screen: who, never the word, never what was said
  for (const [id, w] of Object.entries(WORD_PUSH)) for (const [k, v] of Object.entries(w)) { assert.equal(v.length, 2); assert.ok(v.join().includes('{name}'), `${id} ${k}`); assert.ok(!/[—•·]/.test(v.join()), id); assert.deepEqual([...new Set(v.join().match(/\{\w+\}/g))], ['{name}']); } assert.equal(Object.keys(WORD_PUSH).length, 11); assert.equal(wordPush('es-MX').caught[0], '{name} te cachó.'); assert.equal(wordPush(null).caught[0], '{name} caught you.');
});

// ---------- At home: other places, other languages, the greeting ----------
const { OWNS, wordsId } = await import('../src/i18n/locale.ts'), { listFor, COSTED, costsOf, costAt, PICS } = await import('../src/lib/word/where.ts'), { GREETINGS, eveOf, freeAt, greetingFor, inOne, linesIn, nextFree } = await import('../src/lib/word/greetings.ts'), { HOMES, placeIn } = await import('../src/i18n/place.ts');
const PACKS = Object.fromEntries(await Promise.all(OWNS.map(async id => [id, (await import(`../src/i18n/own/${id}.ts`)).default])));
const flat = (x: any): string[] => (typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(flat) : Object.values(x).flatMap(flat));
/** Dry places, where a kiss isn't what's asked for first, nor money, nor a glass */
const DRY = ['ar', 'id', 'ms', 'bn'];

test('a language only the game speaks says all of it, with the same places to fill in', () => {
  const en: any = pickUi(words, 'en', 'US'), fe: any = pickUi(front, 'en', 'US');
  for (const [id, p] of Object.entries(PACKS)) {
    assert.ok(p.foot.length === 2 && p.foot.every((x: string) => x.length > 1), id);
    for (const [table, base] of [[p.word, en], [p.front, fe]]) for (const k of Object.keys(base)) {
      const v = (table as any)[k]; assert.ok(v !== undefined && v !== '', `${id} ${k}`); const a = flat(base[k]), b = flat(v); assert.equal(b.length, a.length, `${id} ${k}`); a.forEach((x, i) => assert.equal(slots(b[i]), slots(x), `${id} ${k}: ${b[i]}`)); if (k !== 'veto' && k !== 'start') assert.ok(b.some((x, i) => x !== a[i]), `${id} ${k} is still English`);
    }
    for (const x of flat(p)) assert.ok(!/[—•·]/.test(x), `${id}: ${x}`);
    assert.equal(p.word.costs2.length, 4, id); assert.equal(p.word.costsN.length, 4, id); if (DRY.includes(id)) { assert.notEqual(p.word.costs2[0][0], '💋', id); assert.ok(![...p.word.costs2, ...p.word.costsN].some((c: string[]) => /🍺|🍻|🍷|🥂/.test(c[0])), id); }
  }
  // The question about cookies, where the law wants it asked before anything is kept
  for (const id of ['nl', 'pl', 'sv', 'nb', 'da', 'ro']) assert.ok(PACKS[id].consent?.title && PACKS[id].consent?.bannerText, id);
});
test('whoever reads it has a list, wherever they are, and a slip costs what it would there', () => {
  for (const place of [...HOMES, 'EC', 'UY', 'PY', 'LU', 'XX']) for (const [lang, country] of LANGS) { const id = listFor({ lang, country, place, mine: null }); assert.ok(LISTS[id], `${lang} in ${place}: ${id}`); }
  for (const id of OWNS) assert.equal(listFor({ lang: 'en', country: 'GB', place: 'NL', mine: id }), id);
  assert.equal(listFor({ lang: 'en', country: 'GB', place: 'IN', mine: null }), 'en-IN'); assert.equal(listFor({ lang: 'es', country: 'MX', place: 'EC', mine: null }), 'es-LA'); assert.equal(listFor({ lang: 'es', country: 'MX', place: 'MX', mine: null }), 'es-MX'); assert.equal(listFor({ lang: 'es', country: 'ES', place: 'ES', mine: null }), 'es'); assert.equal(listFor({ lang: 'de', country: 'OTHER', place: 'DE', mine: null }), 'de');
  const own = pickUi(words, 'en', 'US') as any; for (const id of COSTED) { assert.ok(LISTS[id], `${id} has prices and no words`); for (const two of [true, false]) { const all = costsOf(id, own, two); assert.equal(all.length, 4, id); assert.equal(new Set(all.map(c => c[0])).size, 4, `${id}: one picture twice`); for (const [pic, what] of all) assert.ok(PICS.has(pic) && what.length > 2 && what.length < 40 && !/[—•·]/.test(what), `${id} ${what}`); } }
  for (const [id, p] of Object.entries(PACKS)) for (const [pic, what] of [...p.word.costs2, ...p.word.costsN]) assert.ok(PICS.has(pic) && what, `${id} ${pic}`); for (const [l, c] of LANGS) { const T: any = pickUi(words, l, c); for (const [pic] of [...T.costs2, ...T.costsN]) assert.ok(PICS.has(pic), `${wordsId(l, c)} ${pic}`); }
  // Two people who don't read the same language still owe each other the same thing
  assert.deepEqual(costAt([['💋', 'un beso'], ['☕', 'un café']], 0, ['☕', 'a coffee']), ['☕', 'un café']); assert.deepEqual(costAt([['💋', 'un beso']], 0, ['🍛', 'a plate of jollof']), ['🍛', 'a plate of jollof']);
  const paid = (p: unknown) => cardFrom({ a: 'Maya', c: 1, p })?.p ?? null; assert.deepEqual(paid(['☕', 'a coffee']), ['☕', 'a coffee']); for (const x of [null, 'x', [], ['☕'], ['<b>', 'x'], ['🔫', 'x'], [1, 2]]) assert.equal(paid(x), null, JSON.stringify(x)); assert.ok(!/https?:|www\./.test((paid(['☕', 'see https://evil.example/x now']) ?? ['', ''])[1]));
});
test('what’s needed in one language can be an ordinary word in another', () => {
  for (const [w, id] of [['nein', 'de'], ['nie', 'pl'], ['nej', 'da'], ['nee', 'nl'], ['hayır', 'tr'], ['לא', 'he'], ['لا', 'ar'], ['नहीं', 'hi'], ['না', 'bn'], ['ไม่', 'th'], ['jangan', 'id'], ['không', 'vi'], ['唔好', 'zh-HK'], ['救命', 'zh-TW'], ['ajutor', 'ro'], ['hjelp', 'nb'], ['hjälp', 'sv'], ['tolong', 'ms'], ['huwag', 'en-PH']] as const) assert.ok(needed(w, id), `${id} ${w}`);
  assert.ok(!needed('nie', 'de')); assert.ok(!needed('tak', 'da'));
});
test('the word is found the way each language writes it', () => {
  assert.equal(finds('ก็ได้ ก็ได้ครับ', 'ก็ได้').length, 2); assert.ok(finds('وخلاص، قلت خلاص', 'خلاص').length >= 1); assert.equal(finds('זה סתם, וסתם', 'סתם').length, 2); assert.equal(finds('gezellig hoor', 'gezellig').length, 1); assert.equal(finds('nie wiem', 'nie wiem już').length, 0);
  assert.ok(!/\p{M}/u.test(blocks('ठीक है')));
});
test('Happy New ████: each place its own, in the order midnight gets there, and never the word before it', () => {
  assert.ok(GREETINGS.length >= 50); assert.equal(new Set(GREETINGS.map(g => g.cc)).size, GREETINGS.length); const eve = '2026-12-31', at = GREETINGS.map(g => freeAt(g, eve)); for (let i = 1; i < at.length; i++) assert.ok(at[i] >= at[i - 1], `${GREETINGS[i].cc} is after ${GREETINGS[i - 1].cc}`);
  assert.equal(new Date(at[0]).toISOString(), '2026-12-31T11:00:00.000Z'); for (const g of GREETINGS) {
    const [a, w, b] = g.text; assert.ok(w.trim() === w && w && (a + b).trim(), g.cc); const open = inOne(g).bits.filter(x => !x[1]).map(x => x[0]).join(''), shut = inOne(g).bits.filter(x => x[1]); assert.ok(shut.length === 1 && shut[0][0] === w && !open.toLocaleLowerCase().includes(w.toLocaleLowerCase()), `${g.cc}: ${open}`); assert.equal(placeIn(g.tz), g.cc, g.cc);
    for (const l of [...linesIn(g), inOne(g)]) { assert.ok(l.wide > 0, g.cc); } assert.equal(linesIn(g).flatMap(l => l.bits).filter(x => x[1]).length, 1, `${g.cc}: one bar`); assert.equal(linesIn(g).flatMap(l => l.bits).map(x => x[0]).join('').replace(/\s+/g, ''), g.text.join('').replace(/\s+/g, ''), g.cc);
  }
  for (const cc of HOMES) assert.ok(GREETINGS.some(g => g.cc === cc), cc);
  assert.equal(greetingFor('en', 'US').text.join(''), 'Happy New Year!'); assert.equal(greetingFor('en', 'GB').cc, 'GB'); assert.equal(greetingFor('pl', 'PL').cc, 'PL'); assert.equal(greetingFor('en', 'ZZ').text.join(''), 'Happy New Year!'); assert.equal(greetingFor('ja', 'US').cc, 'JP', 'in the language it’s read in, wherever they are');
  const first = nextFree(eve, at[0] - 1000)!; assert.equal(first.x.cc, 'NZ'); assert.notEqual(nextFree(eve, at[0] + 1000)!.x.cc, 'NZ'); assert.equal(nextFree(eve, at[at.length - 1] + 1000), null); assert.equal(eveOf(Date.parse('2026-12-31T12:00:00Z')), eve); assert.equal(eveOf(Date.parse('2027-01-01T06:00:00Z')), eve);
});
