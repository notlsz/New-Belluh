// Plot Twist (src/lib/ask, supabase/functions/_shared/asks.ts): what goes in a link, what comes out of one, and whose evenings they are.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AFTER, EAT, askFrom, askHash, askIn, calendarFile, dayOf, evening, eveningsFrom, firstChoice, firstEvenings, newKey, picksFrom, seal, shuffled, small, unseal } from '../src/lib/ask/quiz.ts';
import { nextLook } from '../src/lib/ask/api.ts';
import { isAsk, isOwner, isSealed, SEALED } from '../supabase/functions/_shared/asks.ts';
import { newId } from '../supabase/functions/_shared/halves.ts';
import twist from '../src/i18n/ui/twist.ts';
import { pickUi } from '../src/i18n/ui.ts';

const ask = { by: 'Alex', to: 'Sam', eat: ['ramen', 'tacos'], after: ['arcade', 'walk'], days: ['2027-01-08', '2027-01-09'], hour: 19 } as const, READERS = [['en', 'US'], ['ja', 'JP'], ['ko', 'KR'], ['zh', 'CN'], ['fr', 'FR'], ['it', 'IT'], ['de', 'OTHER'], ['es', 'ES'], ['es', 'MX'], ['pt', 'BR'], ['pt', 'PT']] as const;

test('sealed, only the key in the link opens it, and picks can’t pass for an ask', async () => {
  const key = newKey(), s = await seal(ask, key, 'ask'); assert.ok(isSealed(s, SEALED.ask), String(s.length)); assert.deepEqual(askFrom(await unseal(s, key, 'ask')), { ...ask, eat: [...ask.eat], after: [...ask.after], days: [...ask.days] });
  assert.equal(await unseal(s, newKey(), 'ask'), null); assert.equal(await unseal(s, key, 'picks'), null); assert.ok(!s.includes('Alex') && !atob(s.replace(/-/g, '+').replace(/_/g, '/')).includes('Sam'));
  const p = await seal({ p: [0, 1, 1], day: '2027-01-12' }, key, 'picks'); assert.ok(isSealed(p, SEALED.picks)); assert.deepEqual(picksFrom(await unseal(p, key, 'picks')), { p: [0, 1, 1], day: '2027-01-12' });
  const longest = await seal({ ...ask, by: '美'.repeat(24), to: 'Ж'.repeat(24) }, key, 'ask'); assert.ok(longest.length <= SEALED.ask);
  const id = newId(12); assert.ok(isAsk(id) && isOwner(newId(32))); assert.deepEqual(askIn(askHash(id, key)), { id, key }); for (const bad of ['', '#', `#${id}`, `#${id}.short`, '#ABC.def']) assert.equal(askIn(bad), null, bad);
});

test('what comes out of a link is read as if a stranger had written it', () => {
  assert.equal(askFrom(null), null); assert.equal(askFrom({ ...ask, by: 'www.win-money.com' }), null); assert.equal(askFrom({ ...ask, to: '' }), null); assert.equal(askFrom({ ...ask, days: ['2027-01-08', '2027-01-08'] }), null); assert.equal(askFrom({ ...ask, days: ['tomorrow', '2027-01-08'] }), null);
  const odd = askFrom({ ...ask, eat: ['ramen', '<img>'], after: ['walk', 'walk'], hour: 3 })!; assert.ok(odd.eat.every(e => e in EAT) && odd.after.every(a => a in AFTER) && odd.after[0] !== odd.after[1]); assert.equal(odd.hour, 19);
  assert.equal(picksFrom({ p: [0, 2] }), null); assert.equal(picksFrom({ p: [0, 1, 0, 1] }), null); assert.deepEqual(picksFrom({ p: [], day: 'x' }), { p: [] });
  const a = askFrom(ask)!; assert.equal(evening(a, { p: [0, 0, 1] }), '2027-01-09'); assert.equal(evening(a, { p: [0, 0, 1], day: '2027-01-15' }), '2027-01-15'); assert.equal(evening(a, null), '2027-01-08');
});

test('two evenings to look forward to, whatever day it is', () => {
  for (let i = 0; i < 40; i++) {
    const now = new Date(2026, 11, 20 + i, 23, 50), all = eveningsFrom(now), [a, b] = firstEvenings(now); assert.equal(all.length, 14); assert.equal(new Set(all).size, 14); assert.ok(a < b);
    assert.deepEqual([dayOf(a).getDay(), dayOf(b).getDay()].sort(), [5, 6]); assert.ok((dayOf(a).getTime() - now.getTime()) / 86_400_000 > 1, 'never tomorrow: they have to answer first');
  }
});

test('everywhere starts with something people there would do, and a shuffle always changes it', () => {
  for (const [lang, country] of READERS) {
    const c = firstChoice(country as any, lang), T = pickUi(twist, lang as any, country as any); for (const e of c.eat) assert.ok(T.eat[e]); for (const e of c.after) assert.ok(T.after[e]);
    let x = c; for (let i = 0; i < 30; i++) { const y = shuffled(x); assert.ok(!y.eat.some(e => x.eat.includes(e)) && !y.after.some(e => x.after.includes(e)) && y.eat[0] !== y.eat[1] && y.after[0] !== y.after[1]); x = y; }
    assert.equal(Object.values(T.eat).filter(Boolean).length, Object.keys(EAT).length); assert.equal(Object.values(T.after).filter(Boolean).length, Object.keys(AFTER).length);
    const names = [...Object.values(T.eat), ...Object.values(T.after)]; assert.equal(new Set(names).size, names.length, `${country}: two things with one name`);
  }
  assert.equal(small('A long walk', 'en'), 'a long walk'); assert.equal(small('Ein Spaziergang', 'de'), 'Ein Spaziergang'); assert.equal(small('夜の散歩', 'ja'), '夜の散歩');
});

test('the evening as a file a calendar opens', () => {
  const f = calendarFile({ id: 'x', day: '2027-01-08', hour: 21, title: 'Ramen, then a long walk; with Alex', note: 'How was it?\nhttps://belluh.com/quiz#a.b' });
  assert.match(f, /DTSTART:20270108T210000\r\nDTEND:20270108T000000|DTSTART:20270108T210000\r\nDTEND:20270109T000000/); assert.match(f, /SUMMARY:Ramen\\, then a long walk\\; with Alex/); assert.match(f, /DESCRIPTION:How was it\?\\nhttps/); assert.ok(f.endsWith('END:VCALENDAR\r\n'));
});

test('it looks often while they play, and hardly while nobody has opened it', () => {
  const s = { opened: null, here: false, step: 0, maybes: 0, picks: null, answer: null }; assert.ok(nextLook({ ...s, opened: 'x', here: true }, 0) < 1500); assert.ok(nextLook(s, 0) <= 3000); assert.equal(nextLook(s, 3_600_000), 20_000);
});
