import test from 'node:test';
import assert from 'node:assert/strict';
import { quietSpell, maySayQuiet, myTurn, quietHour, somethingWrong, quietLine, quietAsk, quietInstruction, type Sign } from '../supabase/functions/_shared/quiet.ts';

const TODAY = '2026-12-23', NOW = new Date('2026-12-23T23:00:00Z'), people: [string, string] = ['maya', 'dan'];
const day = (ago: number) => new Date(Date.parse(TODAY) - ago * 86_400_000).toISOString().slice(0, 10);
const at = (ago: number) => new Date(NOW.getTime() - ago * 86_400_000).toISOString();
/** Something from one of them on the given days of every week, for weeks `from` to `to` back */
const habit = (from: number, to: number, days = [1, 3, 5], who = people): Sign[] => {
  const out: Sign[] = [];
  for (let w = from; w <= to; w++) for (const [i, d] of days.entries()) out.push({ day: day(w * 7 + d), by: who[(i + w) % who.length] });
  return out;
};
const spell = (signs: Sign[], more: object = {}) => quietSpell(signs, { people, today: TODAY, ...more });

test('A couple who keep leaving each other things hear nothing', () => {
  assert.equal(spell(habit(0, 9)), null);
  assert.equal(spell([]), null);
});

test('Two quiet weeks after a steady rhythm are noticed, against their own usual', () => {
  const s = spell([...habit(2, 9), { day: day(10), by: 'maya' }]);
  assert.ok(s, 'three days a week, then one day in two weeks');
  assert.equal(s!.usual, 3); assert.equal(s!.lately, 0.5); assert.equal(s!.since, day(10));
});

test('One slow week is just a slow week', () => {
  assert.equal(spell(habit(1, 9)), null, 'last week was normal');
  assert.equal(spell([...habit(2, 9), ...habit(0, 0)]), null, 'this week is back to normal');
});

test('An evening of forty photos is one good day: it does not hide the quiet, and it does not make a rhythm', () => {
  const burst = Array.from({ length: 40 }, () => ({ day: day(9), by: 'dan' }));
  assert.ok(spell([...habit(2, 9), ...burst]));
  const onlyBursts = [3, 6, 9].flatMap(w => Array.from({ length: 40 }, (_, i) => ({ day: day(w * 7), by: people[i % 2] })));
  assert.equal(spell(onlyBursts), null);
});

test('It takes a month together, both of them, and a real habit before there is a usual to miss', () => {
  assert.equal(spell(habit(2, 4)), null, 'three weeks of history');
  assert.equal(spell(habit(2, 9), { together: at(30) }), null, 'connected a month ago');
  assert.ok(spell(habit(2, 9), { together: at(60) }), 'connected two months ago');
  assert.equal(spell(habit(2, 9, [1, 3, 5], ['maya', 'maya'])), null, 'one person’s journal is not the two of them');
  assert.equal(spell(habit(2, 9, [2])), null, 'once a week was their usual');
});

test('A couple who stopped using Belluh are left alone', () => {
  assert.equal(spell(habit(5, 12)), null);
});

test('People who asked to hear more are told a week sooner, but only from a stronger habit', () => {
  const s = habit(1, 9, [1, 2, 4, 6]);
  assert.equal(spell(s), null); assert.ok(spell(s, { weeks: 1 }));
  assert.equal(spell(habit(1, 9, [1, 4]), { weeks: 1 }), null);
});

test('Once a month at most, and longer after a not now', () => {
  assert.ok(maySayQuiet([], NOW));
  assert.ok(!maySayQuiet([{ at: at(20), status: 'accepted' }], NOW)); assert.ok(maySayQuiet([{ at: at(31), status: 'accepted' }], NOW));
  assert.ok(!maySayQuiet([{ at: at(40), status: 'dismissed' }], NOW)); assert.ok(maySayQuiet([{ at: at(46), status: 'dismissed' }], NOW));
  assert.ok(!maySayQuiet([{ at: at(100), status: 'dismissed' }, { at: at(160), status: 'dismissed' }], NOW), 'two in a row');
  assert.ok(maySayQuiet([{ at: at(121), status: 'dismissed' }, { at: at(170), status: 'dismissed' }], NOW));
  assert.ok(quietHour(17) && quietHour(20) && !quietHour(21) && !quietHour(9));
});

test('She asks one of them, so the other just gets asked out', () => {
  const turn = (o: Partial<Parameters<typeof myTurn>[0]>) => myTurn({ iPlannedLast: false, partnerReachable: true, partnerAsked: null, ...o }, NOW);
  assert.ok(turn({}), 'nobody asked yet, and I did not plan the last one');
  assert.ok(!turn({ iPlannedLast: true }), 'I planned the last one: it is the other’s turn');
  assert.ok(turn({ iPlannedLast: true, partnerReachable: false }), 'unless they asked Bella to keep quiet');
  assert.ok(!turn({ partnerAsked: { at: at(0), status: 'open' } }), 'never both at once');
  assert.ok(turn({ partnerAsked: { at: at(4), status: 'open' } })); assert.ok(turn({ partnerAsked: { at: at(4), status: 'dismissed' } }));
  assert.ok(!turn({ partnerAsked: { at: at(9), status: 'accepted' } }), 'they said yes: a plan is on its way');
  assert.ok(turn({ partnerAsked: { at: at(60), status: 'accepted' } }), 'another time, long ago');
});

test('Silence when either of them has written about fear, violence or a crisis, in any language', () => {
  assert.ok(somethingWrong(['A good day', 'he hit me again last night']));
  assert.ok(somethingWrong([null, 'I want to end it all'])); assert.ok(somethingWrong(['彼が怖い'])); assert.ok(somethingWrong(['tengo miedo de él']));
  assert.ok(!somethingWrong(['We argued about the dishes and laughed about it later', null, undefined, '']));
});

test('What she says never names who went quiet, counts, or blames', () => {
  const plain = quietLine('', 'Dan', false);
  assert.equal(plain, "It's been quieter in here than usual for the two of you. No reason needed. Want me to find one small thing for you and Dan this week?");
  const good = "It's been a little quieter here than usual for you two, and that's all right. Shall I find a table at the noodle place you both keep writing about?";
  assert.equal(quietLine(good, 'Dan', false), good);
  assert.equal(quietLine(good.replaceAll("'", '’'), 'Dan', false), good);
  for (const bad of ["Dan hasn't written in two weeks. Want to plan something together this Friday?", 'Dan hasn’t written much here lately. Want to plan something together this Friday?', "You two are drifting apart. Let me plan a dinner for you both this week, somewhere nice.", 'It has been 14 days since either of you wrote anything here. Want me to plan a dinner?', 'Too short.'])
    assert.equal(quietLine(bad, 'Dan', false), plain, bad);
  assert.match(quietLine('', 'Yuki', true), /a film you start at the same moment/);
  assert.match(quietAsk('Yuki', true), /both our time zones/); assert.match(quietAsk('Dan', false), /Dan and me/);
  assert.match(quietInstruction('Maya', 'Dan', false), /Never say or hint who went quiet/);
});
