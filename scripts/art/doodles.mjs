// The drawings on the front page: what two people who can't draw would do in ten seconds. Written down as lines, given a hand that shakes, and
// packed the way real ones are (src/lib/draw/ink.ts).   node --experimental-strip-types scripts/art/doodles.mjs   writes src/lib/draw/samples.ts
import { writeFileSync } from 'node:fs';
import { factsOf, noteOf, pack, unpack } from '../../src/lib/draw/ink.ts';
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, two = Math.PI * 2;
/** Points along a curve, with a hand that isn't steady */
const shaky = (f, n, amp = 7) => { const a = rnd() * 6, b = rnd() * 6, c = rnd() * 6; return Array.from({ length: n + 1 }, (_, i) => { const u = i / n, [x, y] = f(u); return [x + amp * (Math.sin(u * 9 + a) + .5 * Math.sin(u * 23 + b)), y + amp * (Math.cos(u * 8 + c) + .5 * Math.sin(u * 19 + a))]; }); };
const round = (cx, cy, rx, ry, from = -.3, over = 1.06, amp = 7, grow = .05) => shaky(u => { const t = (from + u * over) * two, k = 1 + grow * (u - .5); return [cx + Math.sin(t) * rx * k, cy - Math.cos(t) * ry * k]; }, 46, amp);
const bow = (x0, y0, x1, y1, sag, amp = 4, n = 18) => shaky(u => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag], n, amp);
const dot = (x, y, r = 5) => Array.from({ length: 5 }, (_, i) => [x + Math.cos(i * 1.7) * r, y + Math.sin(i * 1.7) * r]);
/** Loops along a curve: hair that won't lie down */
const curls = (f, loops, r, n = loops * 14) => shaky(u => { const [x, y] = f(u), t = u * loops * two; return [x + Math.cos(t) * r, y + Math.sin(t) * r * .92]; }, n, 6);
const zig = (f, teeth, h) => Array.from({ length: teeth * 2 + 1 }, (_, i) => { const u = i / (teeth * 2), [x, y, nx, ny] = f(u), k = (i % 2 ? h : -h * .2) * (.7 + rnd() * .6); return [x + nx * k + (rnd() - .5) * 14, y + ny * k + (rnd() - .5) * 14]; });
/** Between the corners too, so the pen slows there */
const drawn = pts => pts.flatMap((p, i) => (i ? [0.34, 0.67, 1].map(k => [pts[i - 1][0] + (p[0] - pts[i - 1][0]) * k, pts[i - 1][1] + (p[1] - pts[i - 1][1]) * k]) : [p]));
function sheet(lines, end) { // [ink, points, how fast, how long before it]
  const long = l => l.reduce((n, p, i) => n + (i ? Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0), need = lines.map(([, p, v = 1]) => (long(p) + 60) / v), gaps = lines.map(([, , , g = 150], i) => (i ? g : 0)), k = (end - gaps.reduce((a, b) => a + b, 0)) / need.reduce((a, b) => a + b, 0); let t = 0;
  return { rule: 'plain', lines: lines.map(([ink, p], i) => { t += gaps[i]; const all = long(p) || 1, ms = need[i] * k; let went = 0; const pts = p.map((q, j) => { if (j) went += Math.hypot(q[0] - p[j - 1][0], q[1] - p[j - 1][1]); return [q[0], q[1], t + ms * (went / all || j / p.length)]; }); t += ms; return { ink, pts }; }) };
}
const INK = 0, RED = 1, GOLD = 2, BROWN = 3, BLUE = 4;
// Maya, by Dan: all hair and laughing
const maya = sheet([
  [BROWN, curls(u => { const t = (-.36 + u * .74) * two; return [500 + Math.sin(t) * 262, 520 - Math.cos(t) * 285]; }, 13, 66), 2.1],
  [INK, round(500, 640, 196, 238, -.42, 1.05, 8), 1.2],
  [INK, bow(396, 596, 452, 590, -34), .9], [INK, bow(548, 588, 606, 598, -36), .9],
  [RED, [...bow(404, 716, 602, 708, 14, 4, 12), ...bow(602, 708, 404, 716, 122, 4, 20)], 1.3],
  [INK, bow(494, 628, 512, 672, 10), 1], [INK, dot(318, 700, 9), 1, 110], [INK, dot(690, 694, 9), 1, 90],
  [INK, bow(452, 874, 440, 1000, 0, 5), 1.5, 120], [INK, bow(556, 872, 572, 996, 0, 5), 1.5, 90],
  [BLUE, drawn(zig(u => [250 + u * 510, 1060 - Math.sin(u * Math.PI) * 60, 0, 1], 9, 118)), 2.4, 160],
], 9960);
// Dan, by Maya: eyebrows
const dan = sheet([
  [INK, shaky(u => { const t = (.2 + u * .62) * two; return [500 + Math.sin(t) * 206, 640 - Math.cos(t) * 262 * (Math.cos(t) < 0 ? 1.08 : 1)]; }, 44, 7), 1.3],
  [INK, drawn(zig(u => { const t = (-.24 + u * .48) * two; return [500 + Math.sin(t) * 214, 560 - Math.cos(t) * 196, Math.sin(t), -Math.cos(t)]; }, 11, 118)), 2.2],
  [INK, drawn([[362, 566], [452, 542], [458, 562], [368, 588]]), .8], [INK, drawn([[548, 544], [640, 560], [636, 584], [552, 566]]), .8],
  [INK, dot(414, 628, 12), .8], [INK, dot(590, 626, 12), .8, 110],
  [INK, shaky(u => [504 + 34 * Math.sin(u * 3.1) - u * 12, 616 + u * 106], 14, 3), .9], [RED, bow(430, 806, 584, 790, 44), .9],
  [INK, round(280, 660, 30, 48, .02, .62, 4), 1.1], [INK, round(722, 652, 30, 48, .36, .62, 4), 1.1],
  [BLUE, bow(438, 922, 226, 1128, -60, 6), 1.5], [BLUE, bow(566, 920, 786, 1122, -60, 6), 1.5, 100],
], 8300);
const out = { maya, dan }; let src = `// Two drawings for the front page (scripts/art/doodles.mjs), packed the way real ones are\n`;
for (const [k, d] of Object.entries(out)) { const s = pack(d); if (!unpack(s)) throw new Error(k); console.log(k, s.length, d.lines.reduce((n, l) => n + l.pts.length, 0), JSON.stringify(factsOf(unpack(s))), JSON.stringify(noteOf(unpack(s)))); src += `export const ${k} = '${s}';\n`; }
writeFileSync(new URL('../../src/lib/draw/samples.ts', import.meta.url), src);
