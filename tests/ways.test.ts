import { test } from 'node:test';
import assert from 'node:assert/strict';
import { A_DAY, dayWays, firstWays, nextFree, WAY_ART } from '../src/lib/ways.ts';

test('A first visit is offered what works before there is a story', () => {
  assert.deepEqual(firstWays(true), ['eat', 'day', 'say']); assert.equal(firstWays(false).length, 4);
  for (const two of [true, false]) assert.ok(!firstWays(two).some(w => ['year', 'back', 'mind'].includes(w)));
  assert.ok(!firstWays(false).some(w => ['say', 'free', 'apart'].includes(w)), 'nobody to say it to yet');
});

test('Four a day, others tomorrow, never one that was just used, and the past only when there is one', () => {
  const seen = new Set<string>();
  for (let day = 0; day < 8; day++) for (const age of [0, 30, 400]) {
    const w = dayWays({ two: true, age, day }); assert.equal(w.length, A_DAY); assert.equal(new Set(w).size, A_DAY); if (age === 400) w.forEach(x => seen.add(x));
    assert.equal(w.includes('year'), w.includes('year') && age >= 360); assert.ok(!(w.includes('back') && age < 21));
    assert.notDeepEqual(w, dayWays({ two: true, age, day: day + 1 }), 'tomorrow is another day');
    assert.ok(!dayWays({ two: true, age, day, used: x => x === w[0] }).includes(w[0]));
  }
  assert.deepEqual([...seen].sort(), ['apart', 'day', 'eat', 'free', 'mind', 'say', 'sunday', 'year'], 'all of them come round');
  assert.equal(dayWays({ two: true, age: 30, day: 2, week: true })[0], 'week'); assert.ok(!dayWays({ two: false, age: 400, day: 3 }).some(w => ['say', 'free', 'apart', 'mind'].includes(w)));
  assert.ok(Object.values(WAY_ART).every(Boolean));
});

test('The day to plan is the next one of the weekend, and never today', () => {
  const day = (s: string) => nextFree(new Date(`${s}T12:00:00`)).toDateString();
  assert.equal(day('2026-12-22'), new Date('2026-12-26T12:00:00').toDateString()); assert.equal(day('2026-12-26'), new Date('2026-12-27T12:00:00').toDateString()); assert.equal(day('2026-12-27'), new Date('2027-01-02T12:00:00').toDateString());
});
