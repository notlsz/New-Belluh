// The other phone when there is none: whoever's trying Belluh out has somebody made up for it (docs/try.md), and holding on from afar takes two. That one comes, waits for the thumb on
// this phone, holds on, can't keep still, and lets go after a while if nobody else does. It speaks the same words as a real one (room.ts), so nothing else knows the difference.
import type { Side } from '../kiss/kiss.ts';
import { Room, type Who } from './room.ts';
import type { Wire } from './wire.ts';

export function standIn(who: Who, side: Side, got: (w: Record<string, unknown>) => void, now: () => number, dice: () => number = Math.random): Wire {
  const timers = new Set<ReturnType<typeof setTimeout>>(), in_ = (ms: number, f: () => void) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); }, stop = () => { for (const t of timers) clearTimeout(t); timers.clear(); };
  const r = new Room({ id: 'made-up', side, me: who, days: null, out: w => { const x = w; setTimeout(() => got(x), 45); }, now }); let holding = false;
  const up = () => { if (!holding) return; holding = false; stop(); r.up(); };
  r.on(e => {
    if (e.k === 'down' && !holding) in_(900 + dice() * 700, () => { if (r.here !== 'down') return; holding = true; r.down((dice() - .5) * .3, (dice() - .5) * .3); const secs = 7 + Math.round(dice() * 9); for (let i = 0; i < secs; i++) in_((i + 1) * 1000, () => r.sec(i, Math.round(dice() * 4))); in_(secs * 1000 + dice() * 900, up); });
    // Theirs went up: it's over, and this one's comes up as well, a moment later
    if (e.k === 'up') { if (holding) in_(420, up); else stop(); }
  });
  const beat = setInterval(() => r.tick(), 1000); setTimeout(() => r.open(), 1400);
  return { say: w => { setTimeout(() => r.got(w), 45); }, close: () => { stop(); clearInterval(beat); } };
}
