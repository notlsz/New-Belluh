import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ahead, checkMore, moreDetail, MORE_DID, MORE_NAMES, readDay } from '../supabase/functions/_shared/moretools.ts';
import { rightNow, TOOL_DECLARATIONS, validateToolCall } from '../supabase/functions/_shared/agent.ts';
import { keyOf } from '../supabase/functions/_shared/settle.ts';

test('January 14, said in December, is the one to come', () => {
  assert.deepEqual(ahead({ start: '2026-01-14T19:00', people: 2, options: [{ start: '2026-02-01T10:00' }] }, '2026-12-27'), { start: '2027-01-14T19:00', people: 2, options: [{ start: '2027-02-01T10:00' }] });
  assert.deepEqual(ahead({ at: '2026-12-26T09:00', on: '2026-12-31', until: '2025-05-01' }, '2026-12-27'), { at: '2026-12-26T09:00', on: '2026-12-31', until: '2025-05-01' }, 'yesterday stays yesterday, to be said no to');
});

test('the week ahead by name', () => {
  const now = rightNow('America/Los_Angeles', new Date('2026-12-27T04:00:00Z'));
  assert.match(now, /today is 2026-12-26 and tomorrow is 2026-12-27 \(Sunday\)/); assert.match(now, /Saturday 2027-01-02/);
});

test('a day, in the order of the clock, with the maps of the places she really found', () => {
  const maps = { [keyOf('Tartine')]: 'https://maps/tartine', [keyOf('Night Cap')]: 'https://maps/nightcap' };
  const d = readDay({ title: 'A rainy Saturday', day: '2027-01-02', parts: [{ at: '00:30', what: 'One more at Night Cap' }, { at: '9:30', what: 'Pastries', place: 'Tartine', emoji: '🥐 yum', why: 'You both wrote about it' }, { at: '19:00', what: 'Dinner somewhere' }, { at: 'noon', what: 'x' }] }, '2026-12-27', maps, keyOf);
  assert.ok(typeof d !== 'string'); assert.deepEqual(d.parts.map(p => p.at), ['09:30', '19:00', '00:30']); assert.deepEqual(d.parts.map(p => p.map), ['https://maps/tartine', null, 'https://maps/nightcap']); assert.deepEqual(d.parts.map(p => p.emoji), ['🥐', '🍽️', '✨']);
  assert.match(String(readDay({ title: 'x' }, '2026-12-27')), /title/); assert.match(String(readDay({ title: 'Trip', day: '2026-01-01', parts: [] }, '2026-12-27')), /today or later/); assert.match(String(readDay({ title: 'Trip', day: '2027-01-01', parts: [{ at: '10:00', what: 'Coffee' }] }, '2026-12-27')), /two to ten/);
});

test('every tool she has is known by name once, and a call that makes no sense is no call', () => {
  const names = TOOL_DECLARATIONS.map((t: any) => t.name); assert.equal(new Set(names).size, names.length); for (const n of MORE_NAMES) assert.ok(names.includes(n));
  assert.equal(checkMore('settle', {}), null); assert.equal(checkMore('do_later', { title: 'Rent' }), null); assert.equal(validateToolCall('read_link', { url: '' }), null); assert.ok(validateToolCall('when_free', {})); assert.equal(checkMore('rm_rf', {}), null);
  assert.equal(moreDetail('read_link', { url: 'https://www.events.org/a?b=secret' }), 'events.org'); assert.equal(moreDetail('look_back', { words: ['Rome', 'orange'] }), 'Rome, orange'); assert.ok(Object.values(MORE_DID).every(x => !/[—•·]/.test(x)));
});
