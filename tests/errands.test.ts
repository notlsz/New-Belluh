import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayAfter, nextRun, readErrand, repeatOf, rhythmSaid, runningBlock, whichOf, errandAsk } from '../supabase/functions/_shared/errands.ts';

const LA = 'America/Los_Angeles', NOW = new Date('2026-12-27T04:00:00Z');       // Saturday, 8 PM in Los Angeles

test('the next time round, on their calendar', () => {
  assert.equal(dayAfter('2026-12-27', 'week'), '2027-01-03');
  assert.equal(dayAfter('2027-01-31', 'month'), '2027-02-28');
  assert.equal(dayAfter('2027-02-28', 'month', '2027-01-31'), '2027-03-31', 'the 31st again after a short month');
  assert.equal(dayAfter('2027-01-01', 'weekday'), '2027-01-04', 'Friday to Monday');
  assert.equal(dayAfter('2028-02-29', 'year'), '2029-02-28');
  assert.equal(dayAfter('2026-12-15', 'month'), '2027-01-15');
});

test('seven in the evening stays seven in the evening when the clocks change', () => {
  const e = { next_at: '2027-03-08T03:00:00Z', every: 'week' as const, clock: '19:00', until_on: null };          // Sunday March 7, 7 PM PST
  assert.equal(nextRun(e, LA, new Date('2027-03-08T03:05:00Z')), '2027-03-15T02:00:00.000Z');                     // the 14th is PDT
});

test('one that was missed for a week comes once, not seven times; one that is over does not', () => {
  assert.equal(nextRun({ next_at: '2026-12-20T16:00:00Z', every: 'day', clock: '08:00', until_on: null }, LA, NOW), '2026-12-27T16:00:00.000Z');
  assert.equal(nextRun({ next_at: '2026-12-20T16:00:00Z', every: 'day', clock: '08:00', until_on: '2026-12-22' }, LA, NOW), null);
  assert.equal(nextRun({ next_at: '2026-12-20T16:00:00Z', every: null, clock: '08:00', until_on: null }, LA, NOW), null);
});

test('what she sets is checked', () => {
  const sunday = readErrand({ title: 'What I am grateful to Dan for', todo: 'Ask Maya what Dan did this week that she is grateful for', at: '2026-12-27T19:00', every: 'week' }, LA, NOW);
  assert.ok(typeof sunday !== 'string'); assert.equal(sunday.next_at, '2026-12-28T03:00:00.000Z'); assert.equal(sunday.every, 'week'); assert.equal(sunday.clock, '19:00');
  const rent = readErrand({ title: 'Pay the rent', say: 'The rent is due today.', at: '2026-12-01T09:00', every: 'monthly' }, LA, NOW);
  assert.ok(typeof rent !== 'string'); assert.equal(rent.next_at, '2027-01-01T17:00:00.000Z', 'said after this month\'s: next month'); assert.equal(rent.say, 'The rent is due today.');
  const rain = readErrand({ title: 'Rain on Saturday', say: 'Find something indoors', only_if: 'it looks like rain on Saturday', at: '2027-01-01T12:00' }, LA, NOW);
  assert.ok(typeof rain !== 'string'); assert.equal(rain.say, null, 'with a condition it is thought about, never just sent'); assert.equal(rain.todo, 'Find something indoors');
  assert.match(String(readErrand({ title: 'x' }, LA, NOW)), /title/);
  assert.match(String(readErrand({ title: 'Rent', at: '2027-01-01T09:00' }, LA, NOW)), /words to send/);
  assert.match(String(readErrand({ title: 'Rent', say: 'Rent', at: '2026-12-26T09:00' }, LA, NOW)), /passed/);
  assert.match(String(readErrand({ title: 'Rent', say: 'Rent', at: 'tomorrow' }, LA, NOW)), /YYYY/);
  assert.match(String(readErrand({ title: 'Rent', say: 'Rent', at: '2027-01-01T09:00', every: 'full moon' }, LA, NOW)), /every is/);
  assert.equal(repeatOf('every other week'), 'two_weeks'); assert.equal(repeatOf('Sunday'), 'week'); assert.equal(repeatOf('weekdays'), 'weekday');
});

test('said back the way people say it', () => {
  const at = (iso: string, every: any, clock = '19:00') => rhythmSaid({ next_at: iso, every, clock }, LA);
  assert.equal(at('2026-12-28T03:00:00Z', 'week'), 'every Sunday at 7:00 PM');
  assert.equal(at('2027-01-01T17:00:00Z', 'month', '09:00'), 'on the 1st of every month at 9:00 AM');
  assert.equal(at('2027-01-01T20:00:00Z', null, '12:00'), 'Friday, January 1 at 12:00 PM');
  assert.equal(at('2026-12-28T03:00:00Z', 'two_weeks'), 'every other Sunday at 7:00 PM');
});

test('"stop asking me that thing on Sundays" finds the one on Sundays', () => {
  const rows = [
    { id: '1', title: 'What Maya is grateful to Dan for', every: 'week' as const, clock: '19:00', next_at: '2026-12-28T03:00:00Z' },
    { id: '2', title: 'Pay the rent', every: 'month' as const, clock: '09:00', next_at: '2027-01-01T17:00:00Z' },
  ];
  assert.equal((whichOf(rows, 'that thing on Sundays', LA) as any).id, '1');
  assert.equal((whichOf(rows, 'the rent reminder', LA) as any).id, '2');
  assert.deepEqual(whichOf(rows, 'the dentist', LA), []);
  assert.equal((whichOf([rows[1]], 'stop that', LA) as any).id, '2', 'only one is running: that one');
  assert.match(runningBlock(rows, LA)!, /- Pay the rent: on the 1st of every month at 9:00 AM/);
  assert.equal(runningBlock([], LA), null);
});

test('what she is told never passes for the person speaking', () => {
  const a = errandAsk({ title: 'Rain', todo: 'Tell her', only_if: 'it looks like rain', every: 'week', last_said: 'It will be dry.' }, 'Maya', 'Dan');
  assert.match(a, /^\[From Belluh, not from Maya/); assert.match(a, /stay_quiet/); assert.match(a, /Nothing reaches Dan/); assert.match(a, /Last time you said: "It will be dry\."/);
});
