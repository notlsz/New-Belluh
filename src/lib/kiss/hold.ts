// Two thumbs on one phone, from the first one down to the first one up (docs/kiss.md). Whichever comes first takes the half it's on, the other one gets
// the other. A thumb that slips and comes straight back never left. Knows nothing of a screen: times and places come in, a kiss comes out. Pure.
import { MOST, type Act, type Kiss, type Side } from './kiss.ts';

/** Back within this and it never left; both up within that and neither was first */
export const SLIP = 280, ONCE = 110;
interface Thumb { id: number; x: number; y: number; at: number; /** Up since */ up: number | null; /** Where it was when it came down */ x0: number; y0: number }
export type Phase = 'none' | 'one' | 'both' | 'done';
export class Hold {
  phase: Phase = 'none'; /** Both are down since */ since = 0; result: Kiss | null = null; /** Whose thumb is there alone */ alone: Side | null = null;
  private t: [Thumb | null, Thumb | null] = [null, null]; private way: [number[], number[]] = [[], []]; private first: Side | null = null; private wait = 0;
  /** What the other phone says its thumb did, second by second, when that one is somewhere else (docs/afar.md) */ private said: [number[] | null, number[] | null] = [null, null];
  act: Act; /** How wide a thumb is on this screen: what a move is measured by */ unit: number;
  constructor(act: Act = 'kiss', unit = 90) { this.act = act; this.unit = unit; }
  thumb(s: Side): { x: number; y: number } | null { const t = this.t[s]; return t && t.up === null ? { x: t.x, y: t.y } : null; }
  /** `half`: which half of the screen it came down on. False: there are two already. */
  press(id: number, half: Side, x: number, y: number, now: number): boolean {
    if (this.phase === 'done') return false;
    const back = ([0, 1] as Side[]).find(s => this.t[s] && this.t[s]!.up !== null && now - this.t[s]!.up! <= SLIP);
    if (this.phase === 'both') { if (back === undefined) return false; const t = this.t[back]!; Object.assign(t, { id, x, y, up: null }); return true; }
    const s: Side = this.t[half] ? (half === 0 ? 1 : 0) : half; if (this.t[s]) return false;
    this.t[s] = { id, x, y, at: now, up: null, x0: x, y0: y }; const o = this.t[s === 0 ? 1 : 0];
    if (!o) { this.phase = 'one'; this.alone = s; return true; }
    this.first = s === 0 ? 1 : 0; this.wait = now - o.at; this.phase = 'both'; this.since = now; this.alone = null; this.way = [[0], [0]]; return true;
  }
  move(id: number, x: number, y: number, now: number): void {
    for (const s of [0, 1] as Side[]) { const t = this.t[s]; if (!t || t.id !== id || t.up !== null) continue; if (this.phase === 'both') { const i = Math.floor((now - this.since) / 1000), w = this.way[s]; while (w.length <= i) w.push(0); w[i] += Math.hypot(x - t.x, y - t.y) / this.unit; } t.x = x; t.y = y; }
  }
  lift(id: number, now: number): void {
    for (const s of [0, 1] as Side[]) { const t = this.t[s]; if (!t || t.id !== id || t.up !== null) continue; if (this.phase === 'one') { this.t[s] = null; this.phase = 'none'; this.alone = null; } else if (this.phase === 'both') t.up = now; }
    this.tick(now);
  }
  /** The other phone, about its own thumb: how much it moved in this second, already 0 to 9 */
  told(s: Side, sec: number, moved: number): void { const a = (this.said[s] ??= []); if (sec >= 0 && sec < 600) { while (a.length <= sec) a.push(0); a[sec] = Math.max(0, Math.min(9, Math.round(moved) || 0)); } }
  /** How much a thumb that's on this phone moved in one second, to be told to the other one */
  moved(s: Side, sec: number): number { return moves(this.way[s][sec] ?? 0); }
  /** Whatever has that half down goes up: a phone put away, or a tap that ends it */
  leave(s: Side, now: number): void { const t = this.t[s]; if (t && t.up === null) this.lift(t.id, now); }
  /** Ask it often: that's how it knows that a thumb isn't coming back */
  tick(now: number): Phase {
    if (this.phase !== 'both') return this.phase; const [a, b] = this.t as [Thumb, Thumb], ups = [a.up, b.up];
    if (ups[0] !== null && ups[1] !== null) this.end(Math.min(ups[0], ups[1]), Math.abs(ups[0] - ups[1]) <= ONCE ? null : ups[0] < ups[1] ? 0 : 1);
    else { const s = ups[0] !== null ? 0 : ups[1] !== null ? 1 : null; if (s !== null && now - ups[s]! > SLIP) this.end(ups[s]!, s); else if (now - this.since >= MOST) this.end(now, null); }
    return this.phase;
  }
  private end(at: number, who: Side | null): void { this.result = { ...this.sofar(at), let: this.tapped ? null : who }; this.phase = 'done'; }
  /** While it's going on, and when it's over: the same thing, as far as it's got. What it's drawn from stays the same from the first ring to the last. */
  sofar(now: number): Kiss {
    const ms = Math.max(1, Math.round(now - this.since)), n = Math.max(1, Math.ceil(ms / 1000)), place = (t: Thumb | null): [number, number] => (t ? [near(t.x0 / this.unit), near(t.y0 / this.unit)] : [0, 0]), shook = (s: Side) => { const far = this.said[s], w = this.way[s]; return Array.from({ length: n }, (_, i) => (far ? far[i] ?? 0 : moves(w[i] ?? 0))); };
    return { ms, act: this.act, first: this.tapped ? null : this.first, wait: this.tapped ? 0 : Math.round(this.wait / 100) * 100, let: null, at: [place(this.t[0]), place(this.t[1])], shake: [shook(0), shook(1)] };
  }
  // ---------- For whoever can't hold two thumbs down: a tap starts it, a tap stops it, and nobody was first ----------
  private tapped = false;
  start(now: number): void { if (this.phase === 'done' || this.phase === 'both') return; this.t = [null, null]; this.phase = 'none'; this.tapped = true; this.press(-1, 0, 0, 0, now); this.press(-2, 1, 0, 0, now); }
  stop(now: number): void { if (this.phase !== 'both') return; for (const t of this.t) if (t) t.up = now; this.tick(now); }
}
/** How far a thumb went in a second, as 0 to 9 */
const moves = (w: number) => Math.min(9, Math.round(Math.sqrt(w) * 7));
const near = (v: number) => Math.max(-8, Math.min(8, Math.round(v * 8))) || 0;
