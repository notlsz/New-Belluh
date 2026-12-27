// Two phones, a thumb each (docs/afar.md): who's there, whose thumb is down, and since when, told to one another in a few words. What goes between them is
// "down", "up", how much a thumb moved in each second, and at the end the one line that's kept. Nothing here knows of a network: words come in, words go out,
// so both ends can be tried out in one test (tests/afar.test.ts). What comes in may be from a stranger with a link, so it's never trusted.
import { read, type Side } from '../kiss/kiss.ts';
import { nameFrom } from '../invite.ts';

export type Here = 'out' | 'in' | 'down';
export interface Who { name: string; color: string | null }
export type Told = { k: 'here' } | { k: 'down'; t: number; x: number; y: number } | { k: 'up'; t: number } | { k: 'sec'; i: number; m: number } | { k: 'done'; id: string; line: string };
type Word = { f: string; s: Side; to?: string } & Record<string, unknown>;

/** Not heard from in this long and they're gone; with a thumb down they say something every second */
export const GONE = 9000, QUIET = 4000, HELLO = 2600;
const num = (x: unknown, a: number, b: number): number | null => (typeof x === 'number' && Number.isFinite(x) ? Math.max(a, Math.min(b, x)) : null);
const ID = /^[0-9a-z-]{4,40}$/i;

export class Room {
  here: Here = 'out'; them: Who = { name: '', color: null }; /** Somebody else is with the one who sent the link */ full = false; /** Days since the two were last in one room, as the one who knows says */ days: number | null;
  /** Their clock less ours */ skew = 0;
  private peer: string | null = null; private last = 0; private hello = -Infinity; private best = Infinity; private pings = 0; private mine: { t: number; x: number; y: number } | null = null; private ears = new Set<(e: Told) => void>();
  readonly id: string; readonly side: Side; private me: Who; private out: (w: Word) => void; private now: () => number;
  /** `side`: 0 asks, and has the last word on what it was; 1 comes to them */
  constructor(o: { id: string; side: Side; me: Who; days?: number | null; out: (w: Record<string, unknown>) => void; now: () => number }) { this.id = o.id; this.side = o.side; this.me = o.me; this.days = o.days ?? null; this.out = o.out as (w: Word) => void; this.now = o.now; }
  on(ear: (e: Told) => void): () => void { this.ears.add(ear); return () => { this.ears.delete(ear); }; }
  private tell(e: Told) { for (const f of [...this.ears]) f(e); }
  private say(k: string, more: Record<string, unknown> = {}) { this.out({ f: this.id, s: this.side, ...(this.peer ? { to: this.peer } : {}), k, ...more }); }
  private greet(back = false) { this.hello = this.now(); this.say('hi', { n: this.me.name, c: this.me.color, d: this.days, ...(back ? { b: 1 } : {}) }); }
  private go(h: Here) { if (this.here !== h) { this.here = h; this.tell({ k: 'here' }); } }
  /** The line is open, or is open again */
  open(): void { this.greet(); }
  /** Somebody has just written their name down */
  iAm(me: Who): void { if (me.name === this.me.name && me.color === this.me.color) return; this.me = me; this.greet(this.here !== 'out'); }
  /** What this phone's own thumb does. `x`, `y`: from where its thumb is drawn, in thumbs. */
  down(x: number, y: number): void { this.mine = { t: this.now(), x, y }; this.say('down', { ...this.mine }); }
  up(): void { if (!this.mine) return; this.mine = null; this.say('up', { t: this.now() }); }
  sec(i: number, m: number): void { this.say('sec', { i, m }); }
  done(id: string, line: string): void { this.say('done', { id, l: line }); }
  bye(): void { this.say('bye'); }

  got(raw: unknown): void {
    const w = raw as Word; if (!w || typeof w !== 'object' || typeof w.f !== 'string' || !ID.test(w.f) || w.f === this.id || (w.s !== 0 && w.s !== 1) || w.s === this.side) return;
    const at = this.now(), lost = !this.peer || at - this.last > GONE;
    if (w.k === 'full') { if (w.to === this.id && this.side === 1 && lost) { this.full = true; this.tell({ k: 'here' }); } return; }
    // The one who asked takes the first who comes; whoever comes later is told that there are two already
    if (w.f !== this.peer) {
      if (w.k !== 'hi' || (this.side === 1 && w.to !== undefined && w.to !== this.id)) return;
      if (!lost) { if (this.side === 0) this.out({ f: this.id, s: this.side, to: w.f, k: 'full' }); return; }
      if (this.here !== 'out') this.drop(); this.peer = w.f; this.best = Infinity; this.pings = 0;
    } else if (w.to !== undefined && w.to !== this.id) return;
    this.last = at;
    if (w.k === 'hi') {
      this.them = { name: nameFrom(typeof w.n === 'string' ? w.n : '') ?? '', color: typeof w.c === 'string' && /^[a-z0-9-]{2,16}$/.test(w.c) ? w.c : null }; const d = num(w.d, 0, 999); if (this.side === 1 && d !== null) this.days = Math.round(d); this.full = false;
      if (!w.b) this.greet(true); const met = this.here === 'out'; if (met) this.go('in'); else this.tell({ k: 'here' }); if (this.pings < 4) this.ping();
      // A thumb that was there before them is still there
      if (met && this.mine) this.say('down', { ...this.mine }); return;
    }
    if (w.k === 'ping') { const t = num(w.t, 0, 1e13); if (t !== null) this.say('pong', { t, r: at }); return; }
    if (w.k === 'pong') { const t = num(w.t, 0, 1e13), r = num(w.r, 0, 1e13); if (t === null || r === null) return; const trip = at - t; if (trip >= 0 && trip < this.best) { this.best = trip; this.skew = r - (t + at) / 2; } if (this.pings < 4) this.ping(); return; }
    // When it was on this phone's clock: never later than now, and never longer ago than a slow line
    const t = num(w.t, 0, 1e13), then = t === null ? at : Math.min(at, Math.max(at - 2500, this.best === Infinity ? at : t - this.skew));
    if (w.k === 'down') { this.go('down'); this.tell({ k: 'down', t: then, x: num(w.x, -4, 4) ?? 0, y: num(w.y, -4, 4) ?? 0 }); }
    else if (w.k === 'up') { if (this.here === 'down') { this.go('in'); this.tell({ k: 'up', t: then }); } }
    else if (w.k === 'sec') { const i = num(w.i, 0, 599), m = num(w.m, 0, 9); if (i !== null && m !== null) this.tell({ k: 'sec', i: Math.floor(i), m: Math.round(m) }); }
    else if (w.k === 'done') { if (this.side === 1 && typeof w.id === 'string' && /^[0-9a-f-]{36}$/i.test(w.id) && read(w.l)) this.tell({ k: 'done', id: w.id, line: String(w.l) }); }
    else if (w.k === 'bye') this.drop();
  }
  private ping() { this.pings++; this.say('ping', { t: this.now() }); }
  private drop() { const was = this.here; this.peer = null; if (was === 'down') { this.here = 'in'; this.tell({ k: 'up', t: Math.min(this.now(), Math.max(this.last, this.now() - 2500)) }); } this.go('out'); }
  /** Ask it often: that's how it notices that nobody is there any more */
  tick(): void { const at = this.now(); if (this.peer && at - this.last > (this.here === 'down' ? QUIET : GONE)) this.drop(); if (at - this.hello > HELLO) this.greet(this.here !== 'out'); }
}
