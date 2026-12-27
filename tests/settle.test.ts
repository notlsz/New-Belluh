import { test } from 'node:test';
import assert from 'node:assert/strict';
import { both, cleanSwipes, orderFor, readSettle, stateOf, through } from '../supabase/functions/_shared/settle.ts';

const OPTS = [{ title: 'Ramen', line: 'Taka is open till ten', emoji: '🍜' }, { title: 'Tacos', emoji: '🌮' }, { title: '**Pizza**', emoji: 'pizza' }, { title: 'ramen!', emoji: '🍜' }];
test('cards, checked: no two the same, an emoji each, the right map', () => {
  const d = readSettle({ question: 'What do we eat tonight?', options: OPTS }, { ramen: 'https://maps.example/taka' });
  assert.ok(typeof d !== 'string');
  assert.deepEqual(d.options.map(o => o.title), ['Ramen', 'Tacos', 'Pizza']);
  assert.deepEqual(d.options.map(o => o.emoji), ['🍜', '🌮', '🍽️']);
  assert.equal(d.options[0].url, 'https://maps.example/taka'); assert.equal(d.one, true);
  assert.match(String(readSettle({ question: 'Eat?', options: OPTS.slice(0, 2) })), /3 to 10/);
  assert.match(String(readSettle({ options: OPTS })), /question/);
  const names = readSettle({ question: '고양이 이름 뭐로 하지?', options: ['🐈 모찌', '두부', '콩이', '보리'], one: false });
  assert.ok(typeof names !== 'string'); assert.deepEqual([names.options[0].title, names.options[0].emoji, names.options[1].emoji, names.one], ['모찌', '🐈', '🏷️', false]);
});

test('the first one both want is it', () => {
  assert.deepEqual(stateOf({ mine: [false, true, null], theirs: [true, true, null], one: true }), { state: 'settled', both: [1] });
});

test('nobody is told that a card they want is waiting, or that the other said no', () => {
  assert.deepEqual(stateOf({ mine: [true, true, true], theirs: [false, null, null], one: true }), { state: 'waiting', both: [] });
  assert.deepEqual(stateOf({ mine: [true, true, true], theirs: [null, null, null], one: true }), { state: 'waiting', both: [] }, 'the same, whether they said no or have not looked');
  assert.deepEqual(stateOf({ mine: [true, null, null], theirs: [true, false, true], one: false }), { state: 'mine', both: [] }, 'names are told at the end');
});

test('all of them, when it is a list they are making', () => {
  assert.deepEqual(stateOf({ mine: [true, false, true], theirs: [true, true, true], one: false }), { state: 'settled', both: [0, 2] });
  assert.deepEqual(stateOf({ mine: [true, false, true], theirs: [false, true, false], one: false }), { state: 'none', both: [] });
});

test('each gets every card once, in an order of their own', () => {
  for (let n = 3; n <= 10; n++) {
    const a = orderFor(n, false), b = orderFor(n, true);
    assert.deepEqual([...b].sort((x, y) => x - y), a, `${n}`); assert.notDeepEqual(a, b, `${n}`);
  }
});

test('swipes, whatever comes in', () => {
  assert.deepEqual(cleanSwipes([true, 'yes', false], 4), [true, null, false, null]);
  assert.ok(!through(cleanSwipes([true], 2))); assert.deepEqual(both([true, true], [null, true]), [1]);
});
