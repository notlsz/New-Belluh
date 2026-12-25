// The pen on the paper: a drawing, or as much of it as there was at some moment, at any size (docs/draw-me.md)
import { getStroke } from 'perfect-freehand';
import { INKS, PAPER, penFor, type Drawing, type Line, type Pt } from './ink.ts';

/** A slow hand presses, a fast one hardly touches. Said from the time it took, so it's the same however often a phone looks at the finger. */
const pressed = (pts: Pt[]): number[][] => {
  const out: number[][] = [[pts[0][0], pts[0][1], .6]]; let was = .6;
  for (let i = 1; i < pts.length; i++) { const [a, b, s] = pts[i - 1], [x, y, t] = pts[i], far = Math.hypot(x - a, y - b), p = Math.min(.8, Math.max(.4, .8 - (far / Math.max(8, t - s)) * .13)), n = Math.max(1, Math.ceil(far / 12)); for (let k = 1; k <= n; k++) { was += (p - was) * .22; out.push([a + (x - a) * k / n, b + (y - b) * k / n, was]); } }
  return out;
};
const shape = (pts: Pt[], size: number, done: boolean): Path2D => {
  const p = new Path2D(), o = getStroke(pressed(pts), { size, thinning: size > 40 ? .2 : .62, smoothing: .62, streamline: .36, simulatePressure: false, last: done });
  if (o.length < 3) { const [x, y] = pts[0]; p.arc(x, y, size * .42, 0, 7); return p; }
  p.moveTo((o[0][0] + o[o.length - 1][0]) / 2, (o[0][1] + o[o.length - 1][1]) / 2);
  for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length]; p.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  p.closePath(); return p;
};
const kept = new WeakMap<Line, Path2D>();
/** One line; `live` while the pen is still on it */
export function paintLine(c: CanvasRenderingContext2D, l: Line, size: number, live = false): void {
  let p = live ? undefined : kept.get(l); if (!p) { p = shape(l.pts, size, !live); if (!live) kept.set(l, p); } c.fillStyle = INKS[l.ink]; c.fill(p);
}
/** The context is already scaled so that the paper is PAPER.w wide. `until`: only what was there by then, in ms. */
export function paint(c: CanvasRenderingContext2D, d: Drawing, until = Infinity): void {
  const size = penFor(d.rule);
  for (const l of d.lines) {
    if (l.pts[0][2] > until) break; const end = l.pts[l.pts.length - 1][2]; if (end <= until) { paintLine(c, l, size); continue; }
    const i = l.pts.findIndex(p => p[2] > until), a = l.pts[i - 1], b = l.pts[i], k = (until - a[2]) / Math.max(1, b[2] - a[2]); paintLine(c, { ink: l.ink, pts: [...l.pts.slice(0, i), [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, until]] }, size, true);
  }
}
/** A canvas of this many pixels across, ready for paint() */
export function sheet(cv: HTMLCanvasElement, w: number): CanvasRenderingContext2D | null { const h = Math.round(w * PAPER.h / PAPER.w); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const c = cv.getContext('2d'); if (!c) return null; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(w / PAPER.w, 0, 0, w / PAPER.w, 0, 0); return c; }
