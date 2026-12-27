import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calendarUrl, freeEvenings, freeForBella, readCalendar } from '../supabase/functions/_shared/busy.ts';

const LA = 'America/Los_Angeles', FROM = new Date('2027-01-04T08:00:00Z'), TO = new Date('2027-02-15T08:00:00Z');
const cal = (...events: string[]) => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\n${events.map(e => `BEGIN:VEVENT\r\n${e}\r\nEND:VEVENT\r\n`).join('')}END:VCALENDAR`;
const at = (ics: string, tz = LA) => readCalendar(ics, FROM, TO, tz).map(b => `${new Date(b.from).toISOString().slice(0, 16)}/${Math.round((b.to - b.from) / 60_000)}`);

test('one event, written in every way calendars write a time', () => {
  assert.deepEqual(at(cal('UID:1\r\nDTSTART:20270105T030000Z\r\nDTEND:20270105T050000Z\r\nSUMMARY:Private thing')), ['2027-01-05T03:00/120']);
  assert.deepEqual(at(cal('UID:1\r\nDTSTART;TZID=America/New_York:20270105T190000\r\nDURATION:PT1H30M')), ['2027-01-06T00:00/90']);
  assert.deepEqual(at(cal('UID:1\r\nDTSTART;TZID="Tokyo Standard Time":20270105T190000\r\nDTEND;TZID="Tokyo Standard Time":20270105T200000')), ['2027-01-05T10:00/60']);
  assert.deepEqual(at(cal('UID:1\r\nDTSTART:20270105T190000\r\nDTEND:20270105T200000')), ['2027-01-06T03:00/60'], 'no zone: theirs');
});

test('a line folded in two is one line', () => assert.deepEqual(at(cal('UID:1\r\nDTSTART;TZID=America/Los_An\r\n geles:20270105T190000\r\nDTEND;TZID=America/Los_Angeles:20270105T200000')), ['2027-01-06T03:00/60']));

test('what repeats: every other Tuesday, weekdays, the last Friday, the first Monday, once a year', () => {
  const t = (rule: string, day: string) => at(cal(`UID:1\r\nDTSTART;TZID=America/Los_Angeles:${day}T190000\r\nDTEND;TZID=America/Los_Angeles:${day}T200000\r\nRRULE:${rule}`)).map(x => x.slice(5, 10));
  assert.deepEqual(t('FREQ=WEEKLY;INTERVAL=2;BYDAY=TU', '20261222'), ['01-06', '01-20', '02-03']);
  assert.deepEqual(t('FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20270114T000000Z', '20250106'), ['01-05', '01-07', '01-12', '01-14']);
  assert.deepEqual(t('FREQ=DAILY;COUNT=3', '20270105'), ['01-06', '01-07', '01-08']);
  assert.deepEqual(t('FREQ=MONTHLY;BYDAY=-1FR', '20260130'), ['01-30']);
  assert.deepEqual(t('FREQ=MONTHLY;BYDAY=1MO', '20260105'), ['01-05', '02-02']);
  assert.deepEqual(t('FREQ=MONTHLY;BYMONTHDAY=31', '20250131'), ['02-01']);
  assert.deepEqual(t('FREQ=YEARLY', '20200110'), ['01-11']);
});

test('taken out, moved, cancelled, marked as free: not taken then', () => {
  const master = 'UID:g\r\nDTSTART;TZID=America/Los_Angeles:20270105T190000\r\nDTEND;TZID=America/Los_Angeles:20270105T200000\r\nRRULE:FREQ=WEEKLY;COUNT=4';
  assert.deepEqual(at(cal(`${master}\r\nEXDATE;TZID=America/Los_Angeles:20270112T190000`)).map(x => x.slice(5, 10)), ['01-06', '01-20', '01-27']);
  assert.deepEqual(at(cal(master, 'UID:g\r\nRECURRENCE-ID;TZID=America/Los_Angeles:20270112T190000\r\nDTSTART;TZID=America/Los_Angeles:20270114T080000\r\nDTEND;TZID=America/Los_Angeles:20270114T090000')).map(x => x.slice(5, 16)), ['01-06T03:00', '01-14T16:00', '01-20T03:00', '01-27T03:00']);
  assert.deepEqual(at(cal('UID:1\r\nDTSTART:20270105T030000Z\r\nDTEND:20270105T050000Z\r\nSTATUS:CANCELLED', 'UID:2\r\nDTSTART:20270106T030000Z\r\nDTEND:20270106T050000Z\r\nTRANSP:TRANSPARENT')), []);
});

test('a birthday is not a day away; a week in Lisbon is', () => {
  assert.deepEqual(at(cal('UID:1\r\nDTSTART;VALUE=DATE:20270110\r\nDTEND;VALUE=DATE:20270111')), []);
  assert.deepEqual(at(cal('UID:1\r\nDTSTART;VALUE=DATE:20270110\r\nDTEND;VALUE=DATE:20270117')), ['2027-01-10T08:00/10080']);
});

test('ten years of a daily event is read in a blink', () => {
  const t = performance.now(), n = at(cal(...Array.from({ length: 60 }, (_, i) => `UID:${i}\r\nDTSTART;TZID=America/Los_Angeles:20170105T0${i % 9}0000\r\nDTEND;TZID=America/Los_Angeles:20170105T0${i % 9}3000\r\nRRULE:FREQ=DAILY`))).length;
  assert.ok(n > 100); assert.ok(performance.now() - t < 1500, `${performance.now() - t} ms`);
});

const maya = { name: 'Maya', tz: LA, evenings: [], busy: [{ from: Date.parse('2027-01-06T02:00:00Z'), to: Date.parse('2027-01-06T05:00:00Z') }] }, dan = { name: 'Dan', tz: LA, evenings: [2, 4, 6], busy: null };
test('an evening is open when it is open for both', () => {
  const days = freeEvenings({ from: '2027-01-04', days: 7, people: [maya, dan], taken: [{ from: Date.parse('2027-01-10T03:00:00Z'), to: Date.parse('2027-01-10T05:30:00Z'), what: 'Dinner at Lolo' }], now: FROM });
  assert.deepEqual(days.filter(d => d.free).map(d => d.day), ['2027-01-07']);
  assert.match(days[1].why!, /Maya has something/); assert.match(days[0].why!, /suits Dan/); assert.match(days[5].why!, /Dinner at Lolo/);
  const out = freeForBella(days, [maya, dan], true) as any;
  assert.deepEqual(out.both_free, ['Thursday 2027-01-07, evening']); assert.doesNotMatch(JSON.stringify(out), /Private/);
});

test('what is not known is not said', () => {
  const x = [{ ...maya, busy: null }, { ...dan, evenings: [] }], out = freeForBella(freeEvenings({ from: '2027-01-04', days: 3, people: x, taken: [], now: FROM }), x, true) as any;
  assert.match(out.note, /Nothing is known about when Maya and Dan are free/);
});

test('webcal is https', () => assert.equal(calendarUrl(' webcal://p01-caldav.icloud.com/published/2/abc '), 'https://p01-caldav.icloud.com/published/2/abc'));
