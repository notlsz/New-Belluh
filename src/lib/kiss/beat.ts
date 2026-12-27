// With their eyes shut, all they have is the phone: a tick in the hand and a heartbeat for every second, and a small chime when a thumb is lifted.
// iPhones don't let a page move them, so there it's the sound alone (docs/kiss.md). While their song plays, only what the hand feels is left of it (docs/kiss-song.md).
import { buzz } from '../buzz';
import { awake, ears } from './ear';

function tone(at: number, from: number, to: number, long: number, loud: number, type: OscillatorType = 'sine'): void {
  const ctx = ears(); if (!ctx || !awake()) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + long); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + long + .02);
}
/** Lub, dub. High enough for the speaker of a phone. */
/** `music`: they hear the song instead (sound.ts), so it's only for the hand */
export function beat(music = false): void { buzz([16, 90, 10]); if (music) return; tone(0, 190, 92, .16, .34); tone(.17, 150, 78, .14, .2); }
export function began(music = false): void { buzz(26); if (music) return; tone(0, 260, 392, .22, .16); }
/** Everybody has come in */
export const drop = (): void => buzz([70, 40, 120]);
export function over(music = false): void { buzz([30, 50, 60]); if (music) return; for (const [i, f] of [523.25, 659.25, 783.99].entries()) tone(i * .085, f, f * .998, .5, .13, 'triangle'); }
