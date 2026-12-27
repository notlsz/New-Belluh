// What a kiss looks like (docs/kiss.md). Two thumbs make a heart; every second lays one more ring around each of them, in the color its owner wears, and
// where the two cross the inks print over each other. A thumb that shook drew a shaky ring. The same kiss is the same picture on every phone.
// Pure but for `paint`, which needs a canvas; `svgOf` is the same drawing as text, for a page that's read before its script is in.
import { fromLch, toLch } from '../colors.ts';
import type { Kiss, Side } from './kiss.ts';

export interface Tone { /** Their half of the paper */ ground: string; /** What their thumb prints with */ ink: string }
/** Out of the color of somebody's room (src/lib/draw/day.ts): the half they stand on, and an ink in the same hue that can be seen on both halves */
export function toneOf(color: string): Tone {
  const [, C, h] = toLch(color), k = Math.min(1, C / .09), yellow = Math.max(0, 1 - Math.abs(h - 92) / 55), green = Math.max(0, 1 - Math.abs(h - 150) / 55);
  return { ground: fromLch(.885 + yellow * .035, .026 + .05 * k, h), ink: fromLch(.585 + yellow * .085 + green * .02, .05 + (.175 - yellow * .045 - green * .02) * k, h - yellow * 30) };
}

// ---------- The shape ----------
/** A thumb: leaning away from the other one, so that the two of them stand like a heart */
const LEAN = .7, OUT = .62, WIDE = .78, LONG = 1.2, POINTS = 112;
/** How far apart the rings are once there are so many: they move together as it goes on */
export const gapAt = (n: number): number => .3 * (1 + n / 14) ** -.62;
/** How thick a ring is: a little more of the room the more of them there are, or a long one would be pale */
export const thickAt = (n: number): number => gapAt(n) * Math.min(.62, .52 + n * .0022);
/** Half the width of all of it, with n rings (n needn't be whole) */
export const spanAt = (n: number): number => 1.86 + n * gapAt(n) * 1.57;
/** The middle of it lies this much below the middle of the paper's upper edge and above its lower one */
const LIFT = (n: number) => .02 - n * gapAt(n) * .1;

/** What its bends are drawn from is known the moment the second thumb comes down, so the picture that grows is the one that stays */
export function seedOf(k: Pick<Kiss, 'at' | 'first' | 'wait'>): number { const line = `${k.at.flat().join()}|${k.first}|${Math.round(k.wait / 100)}`; let h = 2166136261; for (let i = 0; i < line.length; i++) h = Math.imul(h ^ line.charCodeAt(i), 16777619); return h >>> 0; }
const dice = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const WAVES = [2, 3, 5, 7] as const, COS = Array.from({ length: POINTS }, (_, i) => Math.cos((i / POINTS) * Math.PI * 2)), SIN = Array.from({ length: POINTS }, (_, i) => Math.sin((i / POINTS) * Math.PI * 2));

/** How each ring of one thumb is bent: the bends wander from ring to ring the way they do in wood, and a shaky second bends its own ring most */
export interface Bends { phase: number[][]; size: number[][] }
export function bendsOf(k: Pick<Kiss, 'shake'>, side: Side, rings: number, seed: number): Bends {
  const r = dice(seed ^ (side ? 0x9e3779b9 : 0x51ed270b)), phase: number[][] = [], size: number[][] = []; let p = WAVES.map(() => r() * 7), s = WAVES.map(() => .4 + r() * .6); const w = k.shake[side];
  for (let i = 0; i <= rings; i++) { const shook = (w.length ? w[Math.min(w.length - 1, Math.max(0, i - 1)) % w.length] : 0) / 9; p = p.map(x => x + (r() - .5) * (.5 + shook * 1.6)); s = s.map(x => Math.max(.15, Math.min(1, x + (r() - .5) * .4))); phase.push(p); size.push(s.map((x, j) => x * (.014 + shook * .072) * [1, .9, .6, .35][j])); }
  return { phase, size };
}
/** One closed line around one thumb. `d`: how far outside its edge, or inside when it's negative. */
export function lineOf(side: Side, d: number, bend: { phase: number[]; size: number[] } | null, at: readonly [number, number] = [0, 0], grow = 1): Float32Array {
  const out = Math.max(0, d), a = WIDE + d, b = LONG + d + out * .25, turn = (side ? 1 : -1) * (LEAN + at[0] * .012 * (side ? 1 : -1)), c = Math.cos(turn), s = Math.sin(turn), cx = (side ? 1 : -1) * (OUT + out * .45) + at[0] * .008, cy = -out * .1 + at[1] * .012, e = 2 / (2.35 - Math.min(.3, out * .12)), big = bend ? 1 + out * .09 : 0, p = new Float32Array(POINTS * 2);
  for (let i = 0; i < POINTS; i++) {
    const co = COS[i], si = SIN[i]; let x = a * Math.sign(co) * Math.abs(co) ** e, y = b * Math.sign(si) * Math.abs(si) ** e; x *= 1 + .1 * (y / b);
    if (bend) { let w = 0; const t = (i / POINTS) * Math.PI * 2; for (let j = 0; j < 4; j++) w += bend.size[j] * Math.sin(WAVES[j] * t + bend.phase[j]); const l = Math.hypot(x, y) || 1; w *= big * grow; x += (x / l) * w; y += (y / l) * w; }
    p[i * 2] = cx + x * c - y * s; p[i * 2 + 1] = cy + x * s + y * c;
  }
  return p;
}
/** The lines of the thumb itself, from its edge inwards */
export const RIDGES = [.15, .29, .43, .57, .69] as const;
export const RIDGE = .052;

// ---------- Held from afar (docs/afar.md) ----------
/** How far apart the two halves are, as a part of the paper's width: wider with every day since they last were in one room, and never so wide that there's no picture left */
export const apartOf = (days: number | undefined): number => (days === undefined ? 0 : .06 + .2 * (1 - Math.exp(-Math.max(0, days) / 14)));
/** What's between them: nothing of either */
export const BETWEEN = '#ffffff';
/** What the gap is a part of: the paper's width, as on a phone. On a computer's wide screen the heart is only as large as the height allows, and the gap no wider for it (styles.css, .is-far). */
const across = (w: number, h: number): number => Math.min(w, h * .82);

// ---------- On a canvas ----------
type C2 = CanvasRenderingContext2D;
const trace = (c: C2, p: Float32Array, x: number, y: number, z: number) => {
  c.beginPath(); const n = p.length / 2, px = (i: number) => x + p[(i % n) * 2] * z, py = (i: number) => y + p[(i % n) * 2 + 1] * z; c.moveTo((px(0) + px(1)) / 2, (py(0) + py(1)) / 2);
  for (let i = 1; i <= n; i++) c.quadraticCurveTo(px(i), py(i), (px(i) + px(i + 1)) / 2, (py(i) + py(i + 1)) / 2); c.closePath();
};
export interface Paper { w: number; h: number; /** Where the heart stands, as a part of the height */ at?: number; /** How much of the width it may have */ room?: number; /** And once there are a few rings */ full?: number; /** Never more of the height than this */ tall?: number; tones: readonly [Tone, Tone]; /** Leave the ground to whoever asks */ bare?: boolean }
const sheets = new WeakMap<C2, [HTMLCanvasElement, HTMLCanvasElement]>();
const ease = (t: number) => 1 - (1 - Math.max(0, Math.min(1, t))) ** 3;
/** How large one unit is with n rings on this paper */
export const scaleOf = (n: number, p: Paper): number => { const room = p.room ?? .88, full = p.full ?? room, more = 1 - Math.exp(-n / 2.2), grown = 1 + (full / room - 1) * more; return Math.min((p.w * room) / 2, ((p.h * (p.tall ?? .7)) / 2) * 1.32 / (full / room)) * grown / spanAt(n); };
/**
 * All of it, as it stood after `t` seconds. `beat`, 0 to 1: how far into a heartbeat it is. `down`: which thumbs are there (the other half waits, paler).
 */
export function paint(c: C2, k: Pick<Kiss, 'ms' | 'at' | 'shake' | 'far'>, seed: number, p: Paper, t = k.ms / 1000, extra: { beat?: number; down?: readonly [boolean, boolean]; min?: number; /** How open the gap still is, 1 to 0, while it closes */ open?: number } = {}): void {
  const secs = Math.min(t, k.ms / 1000), full = Math.floor(secs + 1e-6), part = secs - full, n = Math.max(extra.min ?? 0, full + ease(part * 1.5) * (part > .02 ? 1 : 0)), gap = gapAt(n), gone = apartOf(k.far) * (extra.open ?? 1) * across(p.w, p.h), z = scaleOf(n, gone ? { ...p, w: p.w - gone } : p) * (1 + (extra.beat ?? 0) * .035), mid = p.w / 2, y = p.h * (p.at ?? .5) - LIFT(n) * z;
  if (!p.bare) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = p.tones[0].ground; c.fillRect(0, 0, Math.ceil(mid), p.h); c.fillStyle = p.tones[1].ground; c.fillRect(Math.ceil(mid), 0, p.w, p.h); if (gone) { c.fillStyle = BETWEEN; c.fillRect(mid - gone / 2, 0, gone, p.h); } }
  let two = sheets.get(c); const W = c.canvas.width, H = c.canvas.height; if (!two) { two = [document.createElement('canvas'), document.createElement('canvas')]; sheets.set(c, two); }
  const m = c.getTransform();
  for (const side of [0, 1] as Side[]) {
    const cv = two[side]; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const d = cv.getContext('2d')!; d.setTransform(1, 0, 0, 1, 0, 0); d.clearRect(0, 0, W, H); d.setTransform(m); d.lineJoin = 'round'; const x = mid + (side ? 1 : -1) * gone / 2; if (gone) { d.save(); d.beginPath(); d.rect(side ? x : -1, -1, side ? p.w - x + 1 : x + 1, p.h + 2); d.clip(); } const b = bendsOf(k, side, full + 1, seed), of = (i: number) => ({ phase: b.phase[i], size: b.size[i] }), there = extra.down ? extra.down[side] : true;
    d.globalAlpha = there ? 1 : .42; d.fillStyle = d.strokeStyle = p.tones[side].ink; trace(d, lineOf(side, 0, of(0), k.at[side]), x, y, z); d.fill();
    d.globalCompositeOperation = 'destination-out'; d.globalAlpha = 1; d.lineWidth = RIDGE * z; for (const r of RIDGES) { trace(d, lineOf(side, -r, of(0), k.at[side]), x, y, z); d.stroke(); } d.globalCompositeOperation = 'source-over';
    for (let i = 1; i <= full; i++) { d.lineWidth = thickAt(n) * z; trace(d, lineOf(side, i * gap, of(i), k.at[side]), x, y, z); d.stroke(); }
    if (part > .02) { const g = ease(part * 1.5); d.lineWidth = thickAt(n) * z * g; d.globalAlpha = g; trace(d, lineOf(side, (full + g) * gap, of(full + 1), k.at[side]), x, y, z); d.stroke(); d.globalAlpha = 1; }
    if (gone) d.restore();
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.drawImage(cv, 0, 0); c.restore();
  }
}

// ---------- As text ----------
const pathOf = (p: Float32Array): string => { const n = p.length / 2, f = (v: number) => String(Math.round(v * 100) / 100), x = (i: number) => p[(i % n) * 2], y = (i: number) => p[(i % n) * 2 + 1]; let d = `M${f((x(0) + x(1)) / 2)} ${f((y(0) + y(1)) / 2)}`; for (let i = 1; i <= n; i += 1) d += `Q${f(x(i))} ${f(y(i))} ${f((x(i) + x(i + 1)) / 2)} ${f((y(i) + y(i + 1)) / 2)}`; return `${d}Z`; };
/** Every fourth point is enough for something small */
const few = (p: Float32Array): Float32Array => { const o = new Float32Array(p.length / 4); for (let i = 0; i < o.length / 2; i++) { o[i * 2] = p[i * 8]; o[i * 2 + 1] = p[i * 8 + 1]; } return o; };
export interface Drawn { box: string; sides: { ink: string; thumb: string; ridges: string[]; rings: string[]; width: number }[] }
/** The same drawing as paths: `tall` is how high the paper is for its width */
export function svgOf(k: Pick<Kiss, 'ms' | 'at' | 'shake'>, seed: number, tones: readonly [Tone, Tone], tall = 1.25, room = .88, at = .5): Drawn {
  const lineAt = (...a: Parameters<typeof lineOf>) => few(lineOf(...a)), n = Math.floor(k.ms / 1000 + 1e-6), gap = gapAt(n), half = spanAt(n) / room, h = half * 2 * tall;
  return { box: `${(-half).toFixed(3)} ${(LIFT(n) - h * at).toFixed(3)} ${(half * 2).toFixed(3)} ${h.toFixed(3)}`, sides: ([0, 1] as Side[]).map(side => { const b = bendsOf(k, side, n, seed), of = (i: number) => ({ phase: b.phase[i], size: b.size[i] }); return { ink: tones[side].ink, thumb: pathOf(lineAt(side, 0, of(0), k.at[side])), ridges: RIDGES.map(r => pathOf(lineAt(side, -r, of(0), k.at[side]))), rings: Array.from({ length: n }, (_, i) => pathOf(lineAt(side, (i + 1) * gap, of(i + 1), k.at[side]))), width: thickAt(n) }; }) };
}
