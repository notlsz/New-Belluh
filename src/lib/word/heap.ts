// What a slip costs falls on the side of whoever owes it, and lies there in a heap (docs/dont-say-it.md). Round things with a weight, a floor and two
// walls: enough of the world for kisses. Nothing here draws. Pure, so it's tested (tests/word.test.ts).
export interface Ball { id: string; x: number; y: number; /** Where it was a step ago */ px: number; py: number; r: number; a: number; /** Paid: it's going */ gone?: number; /** In somebody's hand */ held?: boolean }

export class Heap {
  balls: Ball[] = []; w: number; h: number; private quiet = 0;
  constructor(w: number, h: number) { this.w = w; this.h = h; }
  /** How large each is, so that all of them fill about half of the room, two rows of them fit in it, and nobody's kiss is a dot */
  static size(n: number, w: number, h: number): number { return Math.max(13, Math.min(w * .235, h * .262, Math.sqrt((w * h * .5) / Math.max(1, n) / Math.PI))); }
  resize(w: number, h: number): void { const kx = w / this.w; for (const b of this.balls) { b.x *= kx; b.px = b.x; b.y += h - this.h; b.py = b.y; } this.w = w; this.h = h; this.quiet = 0; }
  /** What should be there. New ones come in from above, those that aren't in it any more leave. */
  put(ids: string[], random: () => number = Math.random): void {
    const r = Heap.size(ids.length, this.w, this.h), have = new Map(this.balls.map(b => [b.id, b])); let above = 0;
    for (const id of ids) { const b = have.get(id); if (b) { b.gone = undefined; continue; } const x = r + random() * Math.max(1, this.w - 2 * r); this.balls.push({ id, x, y: -r - above * r * 2.2, px: x + (random() - .5) * 5, py: -r - above * r * 2.2 - 6, r, a: (random() - .5) * 1.6 }); above++; }
    const now = new Set(ids); for (const b of this.balls) { if (!now.has(b.id) && b.gone === undefined) b.gone = 0; else if (b.gone === undefined) b.r += (r - b.r) * (above || Math.abs(b.r - r) > .5 ? .5 : 0); } this.quiet = 0;
  }
  /** One step of a sixtieth of a second. False: nothing moves any more. */
  step(): boolean {
    const target = Heap.size(this.balls.filter(b => b.gone === undefined).length, this.w, this.h); let most = 0;
    for (let s = 0; s < 3; s++) {
      for (const b of this.balls) {
        if (b.held) { b.px = b.x; b.py = b.y; continue; } const vx = (b.x - b.px) * .992, vy = (b.y - b.py) * .996; b.px = b.x; b.py = b.y; b.x += vx; b.y += vy + this.h * .00034; b.a += vx / b.r;
        if (b.y > this.h - b.r && vy > this.h * .006) { b.y = this.h - b.r; b.py = b.y + vy * .36; }
      }
      for (let k = 0; k < 5; k++) {
        for (let i = 0; i < this.balls.length; i++) { const a = this.balls[i]; if (a.gone !== undefined) continue;
          for (let j = i + 1; j < this.balls.length; j++) { const b = this.balls[j]; if (b.gone !== undefined) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, over = (a.r + b.r) * .94 - d; if (over <= 0) continue; const nx = dx / d, ny = dy / d, sa = a.held ? 0 : b.held ? 1 : .5; a.x -= nx * over * sa; a.y -= ny * over * sa; b.x += nx * over * (1 - sa); b.y += ny * over * (1 - sa); }
          if (a.held) continue; if (a.x < a.r) a.x = a.r; if (a.x > this.w - a.r) a.x = this.w - a.r; if (a.y > this.h - a.r) { a.y = this.h - a.r; a.px += (a.x - a.px) * .12; }
        }
      }
    }
    for (const b of this.balls) { if (b.gone !== undefined) b.gone += 1 / 22; else { b.r += (target - b.r) * .14; } most = Math.max(most, b.gone !== undefined ? 1 : Math.hypot(b.x - b.px, b.y - b.py), Math.abs(target - b.r) > .3 ? 1 : 0); }
    this.balls = this.balls.filter(b => (b.gone ?? 0) < 1); this.quiet = most < .09 ? this.quiet + 1 : 0; return this.quiet < 14;
  }
  /** Straight to how it ends up: for a picture, and for whoever would rather nothing moved */
  settle(most = 420): void { for (let i = 0; i < most && this.step(); i++); }
  /** The one under a finger */
  at(x: number, y: number): Ball | null { let best: Ball | null = null, d = Infinity; for (const b of this.balls) { if (b.gone !== undefined) continue; const e = Math.hypot(b.x - x, b.y - y); if (e < b.r * 1.15 && e < d) { d = e; best = b; } } return best; }
  wake(): void { this.quiet = 0; }
}
