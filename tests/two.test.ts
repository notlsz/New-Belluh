// Two names on the front page (src/lib/two.ts): only names get in, a link hands them over the right way round, and nothing in it
// ever reaches a server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dayAt, LAST_DAY, letterFace, twoFrom, twoIn, twoLink } from '../src/lib/two.ts';

test('Only names are taken for names', () => {
  assert.deepEqual(twoFrom(' Anna ', 'Tom'), { me: 'Anna', them: 'Tom' });
  for (const [a, b] of [['結衣', '蓮'], ['지민', '서연'], ['Anne-Marie', "O'Neill"], ['José María', 'Zoë']]) assert.ok(twoFrom(a, b), `${a} & ${b}`);
  for (const [a, b] of [['Anna', ''], ['', 'Tom'], ['<b>Anna</b>', 'Tom'], ['www.evil.com', 'Tom'], ['Anna', 'call 555 0100'], ['A'.repeat(25), 'Tom'], [null, undefined], [7, {}]] as [unknown, unknown][]) assert.equal(twoFrom(a, b), null, `${String(a)} & ${String(b)}`);
});

test('A link says who it’s for and who it’s from, and whoever opens it is the first of the two', () => {
  const link = twoLink('https://belluh.com', '/ja/', { me: '結衣', them: '蓮' }), at = new URL(link);
  assert.equal(at.pathname, '/ja/'); assert.equal(at.search, '', 'the names would reach the server');
  assert.deepEqual(twoIn(at.hash), { me: '蓮', them: '結衣', by: true });
  assert.deepEqual(twoIn(new URL(twoLink('https://belluh.com', '/', { me: 'Anna Lena', them: 'Tom' })).hash), { me: 'Tom', them: 'Anna Lena', by: true });
  for (const h of ['', '#', '#pricing', '#for=Tom', '#for=Tom&by=www.evil.com', '#access_token=x&type=signup']) assert.equal(twoIn(h), null, h);
});

test('A name with no picture is one letter, and only a letter', () => {
  for (const [n, l] of [['tom', 'T'], ['élodie', 'É'], ['蓮', '蓮'], ['지민', '지']]) assert.ok(decodeURIComponent(letterFace(n, 0)).includes(`>${l}</text>`), n);
  assert.ok(!/<[^/>]*<|&"/.test(decodeURIComponent(letterFace('<script>', 1)).replace(/<svg[^>]*>|<path[^>]*>|<text[^>]*>|<\/text>|<\/svg>/g, '')));
});

test('The days run from 1 to 10,957 and never back', () => {
  assert.equal(dayAt(-1), 1); assert.equal(dayAt(0), 1); assert.equal(dayAt(NaN), 1); assert.equal(dayAt(1), LAST_DAY); assert.equal(dayAt(3), LAST_DAY);
  let last = 0; for (let p = 0; p <= 1; p += 0.01) { const d = dayAt(p); assert.ok(d >= last); last = d; }
  assert.ok(dayAt(0.12) < 200, 'the first year should take a while');
});
