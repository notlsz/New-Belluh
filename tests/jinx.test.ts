// Jinx (src/lib/jinx.ts): the same five on both phones, nothing twice too soon, and a score that gives nothing away.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayBefore, firstOf, FIVE, hearts, jinxFrom, jinxOf, score, WHO } from '../src/lib/jinx.ts';
import words from '../src/i18n/ui/jinx.ts';
import { pickUi } from '../src/i18n/ui.ts';

const days = (n: number) => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 11, 26 + i)).toISOString().slice(0, 10));

test('Five a day, the same for both, and every question once in its turn', () => {
  for (const d of days(400)) { const q = jinxOf(d); assert.equal(q.length, FIVE); assert.deepEqual(q, jinxOf(d)); assert.equal(new Set(q.map(x => JSON.stringify(x))).size, FIVE, d); for (const x of q) { if (x.kind === 'who') assert.ok(x.n >= 0 && x.n < WHO); else assert.notEqual(x.two[0], x.two[1]); } }
  const who = days(15).flatMap(d => jinxOf(d).flatMap(q => (q.kind === 'who' ? [q.n] : []))); assert.equal(new Set(who).size, WHO, 'all of them in fifteen days, none twice');
  for (const kind of ['eat', 'after'] as const) { const two = days(136).map(d => [...(jinxOf(d).find(q => q.kind === kind) as any).two].sort().join()); assert.equal(new Set(two).size, 136, `${kind}: every pair before one comes again`); for (let i = 1; i < two.length; i++) assert.notEqual(two[i], two[i - 1]); }
});

test('Every question is asked in every language', () => {
  for (const [l, c] of [['en', 'US'], ['ja', 'JP'], ['ko', 'KR'], ['zh', 'CN'], ['fr', 'FR'], ['it', 'IT'], ['de', 'OTHER'], ['es', 'ES'], ['es', 'MX'], ['pt', 'BR'], ['pt', 'PT']] as const) { const T = pickUi(words, l as any, c as any); assert.equal(T.who.length, WHO, l); assert.equal(new Set(T.who).size, WHO, `${l}-${c}: one is there twice`); for (const w of T.who) assert.match(w, /[?？]$/, w); }
});

test('A score, and hearts that say how it went but not what', () => {
  assert.equal(score([0, 1, 1, 0, 1], [0, 1, 0, 0, 0]), 3); assert.equal(hearts([0, 1, 1, 0, 1], [0, 1, 0, 0, 0]), '💗💗🤍💗🤍'); assert.ok(firstOf('A1', 'b2') && !firstOf('b2', 'A1')); assert.equal(dayBefore('2027-01-01'), '2026-12-31');
  assert.deepEqual(jinxFrom({ mine: [0, 1, 0, 1, 1], played: true, theirs: null, run: 3 }), { mine: [0, 1, 0, 1, 1], played: true, theirs: null, run: 3, called: null }); assert.deepEqual(jinxFrom({ mine: [0, 1], played: 'x', theirs: [2, 0, 0, 0, 0] }), { mine: null, played: false, theirs: null, run: 0, called: null });
});
