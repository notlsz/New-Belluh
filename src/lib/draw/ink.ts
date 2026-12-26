// Draw me (docs/draw-me.md): ten seconds of somebody's finger. Where it went, when, and in which color, small enough for a link, so it can be
// drawn again stroke by stroke at any size. Pure, so it's tested (tests/draw.test.ts).

/** The paper, whatever it's shown at */
export const PAPER = { w: 1000, h: 1250 } as const;
export const INKS = ['#171a2e', '#ea3a63', '#f0a500', '#8b5230', '#2a7fc9'] as const;
/** x, y, and milliseconds since the first touch */
export type Pt = [number, number, number];
export interface Line { ink: number; pts: Pt[] }
/** On some days there's a catch: the ink can't be seen, the pen may only touch once, there's half the time, the pen is a broom, the paper turns */
export const RULES = ['plain', 'dark', 'once', 'five', 'broom', 'turning'] as const;
export type Rule = (typeof RULES)[number];
export interface Drawing { rule: Rule; lines: Line[] }
export const timeFor = (r: Rule): number => (r === 'five' ? 5000 : 10_000);
export const penFor = (r: Rule): number => (r === 'broom' ? 88 : 27);

const MAX_LINES = 220, MAX_POINTS = 2600, MAX_TEXT = 9000;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** Fewer points for the same line: what a hand does between two of them can't be seen */
export function thin(pts: Pt[], near = 5, every = 48): Pt[] {
  if (pts.length < 3) return pts; const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) { const a = out[out.length - 1], b = pts[i]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= near || b[2] - a[2] >= every) out.push(b); }
  out.push(pts[pts.length - 1]); return out;
}

// ---------- Into text and back ----------
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const text = (b: number[]): string => { let s = ''; for (let i = 0; i < b.length; i += 3) { const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0); s += B64[n >> 18] + B64[(n >> 12) & 63] + (i + 1 < b.length ? B64[(n >> 6) & 63] : '') + (i + 2 < b.length ? B64[n & 63] : ''); } return s; };
const bytes = (s: string): number[] | null => { const out: number[] = []; let n = 0, k = 0; for (const c of s) { const v = B64.indexOf(c); if (v < 0) return null; n = (n << 6) | v; k += 6; if (k >= 8) { k -= 8; out.push((n >> k) & 255); n &= (1 << k) - 1; } } return out; };
const TICK = 8;
function write(d: Drawing): string {
  const b: number[] = [1, RULES.indexOf(d.rule)], num = (v: number) => { let x = v; while (x > 127) { b.push((x & 127) | 128); x >>>= 7; } b.push(x); }, both = (v: number) => num(v < 0 ? -v * 2 - 1 : v * 2);
  num(d.lines.length); let t = 0;
  for (const l of d.lines) { b.push(l.ink); num(l.pts.length); let x = 0, y = 0; for (const p of l.pts) { const a = Math.round(p[0]), c = Math.round(p[1]), at = Math.max(t, Math.round(p[2] / TICK)); both(a - x); both(c - y); num(at - t); x = a; y = c; t = at; } }
  return text(b);
}
export function pack(d: Drawing): string { let near = 5, s = write({ ...d, lines: d.lines.map(l => ({ ...l, pts: thin(l.pts, near) })) }); while (s.length > MAX_TEXT && near < 60) { near *= 1.5; const n = near; s = write({ ...d, lines: d.lines.map(l => ({ ...l, pts: thin(l.pts, n, 48 * n / 5) })) }); }
  // Nobody's finger is that fast; a mouse on fire is
  for (let k = 2; s.length > MAX_TEXT && k < 12; k++) { const n = k; s = write({ ...d, lines: d.lines.map(l => ({ ...l, pts: l.pts.filter((_, i) => i % n === 0 || i === l.pts.length - 1) })) }); }
  return s;
}
/** Whatever comes out of a link is read as if a stranger had written it. Null: it isn't one of ours. */
export function unpack(s: unknown): Drawing | null {
  if (typeof s !== 'string' || s.length < 6 || s.length > MAX_TEXT) return null; const b = bytes(s); if (!b || b[0] !== 1 || !RULES[b[1]]) return null;
  let i = 2, bad = false; const num = () => { let v = 0, k = 0; for (;;) { const c = b[i++]; if (c === undefined || k > 21) { bad = true; return 0; } v |= (c & 127) << k; if (c < 128) return v; k += 7; } }, both = () => { const v = num(); return v & 1 ? -(v + 1) / 2 : v / 2; };
  const n = num(), lines: Line[] = [], rule = RULES[b[1]], end = timeFor(rule) + 400; let t = 0, all = 0; if (!n || n > MAX_LINES) return null;
  for (let k = 0; k < n && !bad; k++) {
    const ink = b[i++], m = num(); if (!(ink < INKS.length) || !m || (all += m) > MAX_POINTS) return null; let x = 0, y = 0; const pts: Pt[] = [];
    for (let j = 0; j < m; j++) { x += both(); y += both(); t += num(); if (bad || Math.abs(x) > 4000 || Math.abs(y) > 4000) return null; pts.push([clamp(x, -60, PAPER.w + 60), clamp(y, -60, PAPER.h + 60), Math.min(t * TICK, end)]); }
    lines.push({ ink, pts });
  }
  return bad ? null : { rule, lines };
}

// ---------- What can be said about how it was drawn ----------
export interface Facts {
  lines: number; /** When the pen left the paper for good */ used: number; /** What was left of the time */ spare: number; /** Stopped by the clock, in the middle of a line */ cut: boolean;
  first: number; /** The line that took longest, and its share */ longest: number; share: number; pause: { ms: number; at: number } | null;
  /** How much of the paper it fills, and where its middle is: -1 to 1 */ fills: number; lean: number; low: boolean;
  colors: number; /** Sharp turns in the busiest line */ turns: number; /** Small round things in the upper part of it */ rounds: number; /** The bigger of two eyes, by how much */ eyes: number | null;
}
const span = (l: Line) => l.pts[l.pts.length - 1][2] - l.pts[0][2];
export const box = (ls: Line[]) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const l of ls) for (const [x, y] of l.pts) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return { x: a, y: b, w: c - a, h: d - b }; };
export function factsOf(d: Drawing): Facts {
  const ls = d.lines, end = ls[ls.length - 1].pts, used = end[end.length - 1][2], full = timeFor(d.rule), all = box(ls), spans = ls.map(span), longest = Math.max(...spans), drew = spans.reduce((a, b) => a + b, 0);
  let pause: Facts['pause'] = null; for (let i = 1; i < ls.length; i++) { const from = ls[i - 1].pts[ls[i - 1].pts.length - 1][2], ms = ls[i].pts[0][2] - from; if (!pause || ms > pause.ms) pause = { ms, at: from }; }
  const turns = Math.max(...ls.map(l => { let n = 0, was: [number, number] | null = null, a = l.pts[0]; for (const p of l.pts) { const dx = p[0] - a[0], dy = p[1] - a[1], m = Math.hypot(dx, dy); if (m < 22) continue; if (was && (dx * was[0] + dy * was[1]) / m < -.2) n++; was = [dx / m, dy / m]; a = p; } return n; }));
  // Dots and small loops that lie inside the rest of it, above its middle
  const small = ls.map(l => ({ l, b: box([l]) })).filter(({ b }) => Math.max(b.w, b.h) < Math.max(70, all.w * .3) && b.y + b.h / 2 < all.y + all.h * .62 && b.y + b.h / 2 > all.y + all.h * .16 && b.x + b.w / 2 > all.x + all.w * .1 && b.x + b.w / 2 < all.x + all.w * .9 && Math.min(b.w, b.h) > Math.max(b.w, b.h) * .45);
  let eyes: number | null = null; if (small.length === 2) { const [p, q] = small.map(s => Math.max(s.b.w, s.b.h, 24)), dy = Math.abs(small[0].b.y - small[1].b.y), dx = Math.abs(small[0].b.x - small[1].b.x); if (dx > dy * 1.6) eyes = Math.max(p, q) / Math.min(p, q); }
  const cx = all.x + all.w / 2;
  return { lines: ls.length, used, spare: Math.max(0, full - used), cut: full - used < 90 && longest > 60, first: spans[0], longest, share: drew ? longest / drew : 1, pause: pause && pause.ms > 0 ? pause : null, fills: (all.w * all.h) / (PAPER.w * PAPER.h), lean: clamp((cx / PAPER.w) * 2 - 1, -1, 1), low: all.y > PAPER.h * .42, colors: new Set(ls.map(l => l.ink)).size, turns, rounds: small.length, eyes };
}

/** The plaque says one thing about how it was drawn, and it's always true. Which one, and the numbers in it: the words are in i18n/ui/draw.ts. */
export const NOTES = ['cut', 'spare', 'one', 'many', 'few', 'pause', 'first', 'tiny', 'huge', 'eyes', 'rounds', 'left', 'right', 'ink', 'every', 'turns', 'low', 'night', 'tries', 'share', 'calm', 'dark', 'once', 'five', 'broom', 'turning'] as const;
export type Note = (typeof NOTES)[number];
export interface Said { id: Note; n: Partial<Record<'n' | 's' | 't' | 'p' | 'r' | 'x', number>> }
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const secs = (ms: number) => Math.round(ms / 100) / 10;
/** The same on both phones: it hangs on the drawing alone, how many tries it took and the hour on the artist's own clock */
export function noteOf(d: Drawing, x: { tries?: number; hour?: number } = {}): Said {
  const f = factsOf(d), can: [number, Said][] = [], say = (weight: number, id: Note, n: Said['n'] = {}) => can.push([weight, { id, n }]);
  if (d.rule !== 'plain') say(7, d.rule === 'dark' ? 'dark' : d.rule);
  if ((x.tries ?? 1) > 2) say(9, 'tries', { n: x.tries });
  if (x.hour !== undefined && x.hour >= 0 && x.hour < 5) say(8, 'night', { n: x.hour });
  if (f.eyes && f.eyes >= 1.6) say(9, 'eyes', { x: Math.round(f.eyes * 10) / 10 });
  if (f.rounds >= 3 && f.rounds <= 9) say(6, 'rounds', { n: f.rounds });
  if (f.lines === 1 && d.rule !== 'once') say(9, 'one'); else if (f.lines >= 18) say(7, 'many', { n: f.lines }); else if (f.lines >= 2 && f.lines <= 4) say(6, 'few', { n: f.lines });
  if (f.cut) say(5, 'cut'); else if (f.spare > 1800) say(6, 'spare', { s: secs(f.spare) });
  if (f.pause && f.pause.ms > 1100) say(6, 'pause', { t: secs(f.pause.at), s: secs(f.pause.ms) });
  if (f.lines > 2 && f.first > 2600 && f.used - f.first > 800) say(6, 'first', { s: secs(f.first), r: secs(f.used - f.first) });
  if (f.lines > 2 && f.share > .45) say(4, 'share', { p: Math.round(f.share * 100) });
  if (f.fills < .14) say(8, 'tiny', { p: Math.max(1, Math.round(f.fills * 100)) }); else if (f.fills > .82) say(6, 'huge');
  if (f.fills < .6 && f.lean < -.2) say(5, 'left'); else if (f.fills < .6 && f.lean > .2) say(5, 'right');
  if (f.turns >= 9) say(6, 'turns', { n: f.turns }); if (f.low) say(5, 'low');
  if (f.colors === INKS.length) say(8, 'every'); else if (f.colors === 1 && f.lines > 4) say(2, 'ink');
  say(1, 'calm', { s: secs(f.used) });
  // Something rare is worth more, and the same drawing always says the same
  const seed = hash(d.lines.map(l => `${l.ink}${l.pts.length}${Math.round(l.pts[0][0])}`).join()), best = can.sort((a, b) => b[0] - a[0]).slice(0, 3), sum = best.reduce((a, b) => a + b[0], 0); let at = (seed % 1000) / 1000 * sum;
  for (const [w, s] of best) { at -= w; if (at < 0) return s; } return best[0][1];
}
