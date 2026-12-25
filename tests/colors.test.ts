// Every pastel, and what can be read on it (src/lib/colors.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLORS, EVERY, colorOf, contrast, fromLch, hueOf, isColorKey, mixKey, monthColor, shades, toLch } from '../src/lib/colors.ts';

const months = Array.from({ length: 12 }, (_, m) => monthColor(new Date(2027, m, 9))), mixes = Array.from({ length: 72 }, (_, i) => colorOf(mixKey(i * 5))!), all = [...COLORS, ...months, ...mixes];

test('twenty-four in the box, twelve that come once a year, and the whole wheel', () => {
  assert.equal(COLORS.length, 24); assert.equal(new Set([...COLORS, ...months].map(c => c.key)).size, 36); assert.equal(new Set(mixes.map(c => c.bg)).size, 72, 'every place on the wheel is another color');
  for (const c of COLORS) assert.equal(colorOf(c.key), c); assert.equal(colorOf(months[0].key), months[0], 'somebody who wears January’s keeps it');
});

test('each is a pastel, and everything the app writes can be read on it', () => {
  for (const c of all) {
    const [L, C] = toLch(c.bg); assert.ok(L > 0.84 && L < 0.97 && C < 0.13, `${c.key} ${L.toFixed(3)} ${C.toFixed(3)}`);
    assert.ok(contrast('#0f172a', c.bg) > 11, `${c.key}: headlines`); assert.ok(contrast('#334155', c.bg) > 6.4, `${c.key}: small print`); assert.ok(contrast('#0f172a', c.shell) > 8, `${c.key}: a letter on a face`);
    for (const on of [c.bg, '#ffffff', c.soft]) assert.ok(contrast(c.ink, on) >= 4.5, `${c.key}: its own words on ${on}, ${contrast(c.ink, on).toFixed(2)}`);
    for (const s of Object.values(shades(c))) assert.match(s, /^#[0-9a-f]{6}$/);
  }
});

test('no two in the box look the same', () => {
  const lab = (x: string) => { const [L, C, h] = toLch(x); return [L, C * Math.cos((h * Math.PI) / 180), C * Math.sin((h * Math.PI) / 180)]; }, far = (a: string, b: string) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));
  COLORS.forEach((a, i) => COLORS.slice(i + 1).forEach(b => assert.ok(far(a.shell, b.shell) > 0.014, `${a.key} and ${b.key}: ${far(a.shell, b.shell).toFixed(4)}`)));
});

test('what was chosen before the box still is; pink was everybody’s, so it’s no choice', () => {
  assert.equal(colorOf('blue')?.key, 'blueberry'); assert.equal(colorOf('mint')?.key, 'mint'); for (const none of ['pink', EVERY, '', null, undefined, 'mix-360', 'mix-', 'red']) assert.equal(colorOf(none), null, String(none));
  assert.ok(isColorKey(EVERY) && isColorKey('ube') && isColorKey('mix-210') && !isColorKey('blue') && !isColorKey('pink') && !isColorKey('mix-999') && !isColorKey(7));
  assert.equal(hueOf('mix-0'), 0); assert.equal(mixKey(-1), 'mix-359'); assert.equal(mixKey(360), 'mix-0'); const [, , h] = toLch(fromLch(0.9, 0.07, 210)); assert.ok(Math.abs(h - 210) < 3);
});
