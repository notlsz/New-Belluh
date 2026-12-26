// What the screen does to what a kiss sounds like (docs/kiss-song.md): their two colors for the first six seconds, and once everybody has come in the two halves change with the
// music. Whoever's kissing has their eyes shut; it's for whoever's holding the camera, and for the clip. Never more than one change in three quarters of a second. Pure.
import { BEAT, CHORD, stageAt, type Stage } from './song.ts';
import type { Tone } from './print.ts';
import { fromLch, toLch } from '../colors.ts';

const BOX: readonly Tone[] = ['#ffd035', '#b79bff', '#74e0a4', '#ff8fb8', '#5fd9d3', '#ffa279', '#7db8ff'].map(ground => { const [, C, h] = toLch(ground); return { ground, ink: fromLch(.47, Math.min(.2, C * 1.5), h > 70 && h < 110 ? h - 42 : h) }; });
/** Two that stand well beside each other, and none of them in the pair before */
const PAIRS: readonly [number, number][] = [[0, 1], [2, 3], [5, 6], [1, 2], [3, 0], [4, 5], [6, 3], [0, 4]];
/** The two halves for a moment of it: `n` counts the changes, whichever of them it is */
export const lit = (stage: Stage, t: number, own: readonly [Tone, Tone], seed: number): readonly [Tone, Tone] => { if (stage !== 'full' && stage !== 'lift') return own; const n = Math.floor(t / (stage === 'full' ? CHORD : BEAT) + 1e-6), [a, b] = PAIRS[(((n + seed) % PAIRS.length) + PAIRS.length) % PAIRS.length]; return [BOX[a], BOX[b]]; };
export const tonesAt = (t: number, own: readonly [Tone, Tone], seed: number): readonly [Tone, Tone] => (t < 0 ? own : lit(stageAt(Math.floor(t / CHORD + 1e-6)), t, own, seed));
/** How far into a heartbeat it is, 0 to 1: softly once a chord, then with the drums, and once, when everybody comes in, a good deal more */
export function beatOf(stage: Stage, t: number, fresh: boolean): number { const in1 = t % CHORD, inB = t % BEAT; return stage === 'full' || stage === 'lift' ? (fresh && in1 < BEAT ? 2.6 * Math.exp(-in1 * 5) : Math.exp(-inB * 7) * (in1 < BEAT ? 1.25 : .8)) : stage === 'build' ? Math.exp(-inB * 7) * .9 : Math.exp(-in1 * 5) * .75; }
export function pulseAt(t: number): number { if (t < .02) return 0; const i = Math.floor(t / CHORD + 1e-6), stage = stageAt(i); return beatOf(stage, t, i > 0 && stageAt(i - 1) !== stage); }
