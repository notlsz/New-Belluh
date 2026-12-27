// What a kiss sounds like (docs/kiss-song.md). The two of them write one song together, a kiss at a time: it goes on where the last one stopped, and what's played is worked
// out from the one line that's kept of each kiss (kiss.ts), so it's the same on both phones and as often as it's played again. The left thumb is the left hand on the piano, the
// right one has the tune, and a thumb that can't keep still plays more notes. Six seconds in, everybody else comes in. Pure, so it's tested (tests/song.test.ts); sound.ts plays it.
import type { Kiss } from './kiss.ts';
import { seedOf } from './print.ts';

/** Eighty beats a minute: two beats a chord, four chords a line, and a line is six seconds */
export const BEAT = .75, CHORD = 1.5, LINE = 4, STEP = CHORD / 8, SIX = 4;
/** Piano, harp, cellos, violas, violins, bells, voices, timpani; a bass and a heart that are made on the spot; and the drums */
export type Inst = 'p' | 'h' | 'c' | 'a' | 'v' | 'g' | 'o' | 't' | 'sub' | 'heart' | 'kick' | 'clap' | 'hat' | 'open' | 'shak' | 'crash' | 'rise';
export interface Note { /** Seconds from the start, and how long it's held */ t: number; d: number; i: Inst; /** Which note, as pianos number them */ m: number; /** How loud, 0 to 1 */ v: number; /** Left to right, -1 to 1 */ pan?: number; /** How slowly it comes in */ a?: number }

// ---------- What there is to write with ----------
/** Chords by their steps, in half tones above the key's own note: root, third, fifth, and a color that's kept on top */
const CH = { I: [0, 4, 7, 2], Im: [0, 4, 7, 11], ii: [2, 5, 9, 0], iii: [4, 7, 11, 2], IV: [5, 9, 0, 4], V: [7, 11, 2, 9], vi: [9, 0, 4, 7], vii: [11, 2, 5, 9], III: [4, 8, 11, 2], VI: [9, 1, 4, 7], iv: [5, 8, 0, 2] } as const;
type Step = keyof typeof CH;
const said = (s: string) => s.split(' ') as Step[];
/** The rounds love songs go in, by where they're at home. Why each is where it is: docs/kiss-song.md. */
export const ROUNDS = {
  pop: said('I V vi IV I V vi IV'), north: said('vi IV I V vi IV I V'), royal: said('IV V iii vi IV V iii vi'), canon: said('I V vi iii IV I IV V'), long: said('IV V iii vi ii V I I'), giro: said('I vi IV V I vi ii V'),
  leaves: said('ii V Im IV vii III vi vi'), bossa: said('Im VI ii V iii VI ii V'), bolero: said('vi ii III vi IV ii III vi'), cadence: said('vi V IV III vi V IV III'), highlife: said('I IV V IV I vi IV V'),
} as const;
export type Round = keyof typeof ROUNDS;
/** What the drums do once they come in */
export type Groove = 'pop' | 'bossa' | 'afro' | 'soft';
const AT: Record<string, [Round, Groove]> = {
  JP: ['royal', 'pop'], TW: ['long', 'pop'], HK: ['long', 'pop'], CN: ['long', 'pop'], SG: ['long', 'pop'], MY: ['royal', 'pop'], KR: ['canon', 'pop'], TH: ['royal', 'pop'], VN: ['royal', 'soft'], ID: ['canon', 'pop'], PH: ['giro', 'soft'],
  IT: ['giro', 'soft'], FR: ['leaves', 'soft'], BE: ['leaves', 'soft'], BR: ['bossa', 'bossa'], PT: ['bolero', 'soft'], ES: ['cadence', 'soft'], MX: ['bolero', 'soft'], CO: ['bolero', 'soft'], AR: ['bolero', 'soft'], CL: ['bolero', 'soft'], PE: ['bolero', 'soft'],
  TR: ['cadence', 'pop'], GR: ['cadence', 'soft'], IL: ['cadence', 'pop'], AE: ['bolero', 'pop'], SA: ['bolero', 'pop'], EG: ['bolero', 'pop'], QA: ['bolero', 'pop'], KW: ['bolero', 'pop'], IN: ['north', 'soft'], BD: ['north', 'soft'], PK: ['north', 'soft'], LK: ['north', 'soft'],
  NG: ['highlife', 'afro'], KE: ['highlife', 'afro'], GH: ['highlife', 'afro'], ZA: ['highlife', 'afro'], SE: ['north', 'pop'], NO: ['north', 'pop'], DK: ['north', 'pop'], FI: ['north', 'pop'], DE: ['north', 'pop'], AT: ['north', 'pop'], PL: ['north', 'pop'], CZ: ['north', 'pop'],
};
export const roundAt = (place: string | null | undefined): [Round, Groove] => AT[place ?? ''] ?? ['pop', 'pop'];

const dice = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const mod = (n: number, k: number) => ((n % k) + k) % k;

// ---------- The tune ----------
/** A few notes over one chord: when, how long (in sixteenths), and which note above the key's own */
export type Cell = [at: number, long: number, m: number][];
const CELL: Record<string, [number, number][]> = { a: [[0, 8]], b: [[0, 4], [4, 4]], c: [[0, 3], [3, 3], [6, 2]], d: [[2, 2], [4, 4]], e: [[0, 6], [6, 2]], f: [[0, 2], [2, 2], [4, 4]], g: [[4, 2], [6, 2]], h: [[0, 3], [3, 5]], j: [[0, 2], [2, 4], [6, 2]] };
/** Rhythms for two lines. The second says the first again and ends another way: that's what makes it a tune and not a walk. */
const VERSE = ['cedb ceda', 'fhfb fhfa', 'dbdg dbda', 'hehg heha', 'cbfe cbfa', 'jbje jbja', 'ehec ehea', 'fcfb fcha'], CHORUS = ['heha hecb', 'ebeg ebha', 'ahac ahfa', 'chce chha', 'behg beha', 'ejeb ejha', 'hbhc hbea', 'afag afha'];
/** How high it goes, chord by chord, from the bottom of what's easily sung to the top */
const CLIMB = [[.2, .5, .65, .4, .25, .6, .8, .5], [.55, .35, .5, .2, .6, .45, .75, .4], [.3, .3, .6, .7, .35, .5, .9, .6], [.6, .7, .4, .3, .55, .8, .6, .35]], HEIGHT = [[.75, 1, .8, .5, .85, 1, .6, .7], [.95, .7, .85, .55, 1, .75, .9, .6], [.6, .85, 1, .7, .7, .95, 1, .65], [1, .8, .6, .75, .95, 1, .7, .55]];
const FIVE = new Set([0, 2, 4, 7, 9]), SEVEN = new Set([0, 2, 4, 5, 7, 9, 11]);
function write(seed: number, round: Round, chorus: boolean): Cell[] {
  const r = dice(seed ^ (chorus ? 0x5bd1e995 : 0x1b873593)), pick = <T,>(a: readonly T[]): T => a[Math.floor(r() * a.length)], steps = ROUNDS[round], rhythm = pick(chorus ? CHORUS : VERSE).replace(' ', ''), way = pick(chorus ? HEIGHT : CLIMB), low = chorus ? 7 : 2, high = chorus ? 21 : 16;
  const out: Cell[] = []; let last = low + (high - low) * way[0], same = 0;
  for (let i = 0; i < 8; i++) {
    const tones = CH[steps[i]], in4 = new Set(tones.slice(0, 3).map(x => mod(x, 12))), odd = tones.some(x => !SEVEN.has(mod(x, 12))), cell: Cell = [], notes = CELL[rhythm[i]];
    // The same rhythm over the same chords says the same thing again: two chords of it, before it goes its own way
    const before = i >= 4 && i < 6 && steps[i] === steps[i - 4] && rhythm[i] === rhythm[i - 4] ? out[i - 4] : null; if (before) { out.push(before); last = before[before.length - 1][2]; continue; }
    notes.forEach(([at, long], k) => {
      const strong = at === 0 || at === 4 || long >= 4, goal = low + (high - low) * (way[i] + (way[(i + 1) % 8] - way[i]) * (at / 8)), end = i === 7 && k === notes.length - 1; let best = 0, least = 1e9;
      for (let m = low - 1; m <= high + 1; m++) {
        const pc = mod(m, 12); if (!SEVEN.has(pc) && !in4.has(pc)) continue; if (odd && !in4.has(pc) && [...in4].some(x => mod(x - pc, 12) === 1 || mod(pc - x, 12) === 1)) continue;
        const leap = Math.abs(m - last), away = Math.abs(m - goal);
        let cost = away * .34 + (leap === 0 ? 1.15 + same * 1.3 : leap <= 2 ? 0 : leap <= 4 ? .35 : leap === 5 ? .7 : leap === 7 ? 1.1 : leap === 12 ? 2 : leap <= 9 ? 2.1 : 5) + (strong && !in4.has(pc) ? (pc === mod(tones[3], 12) ? 1.2 : 4.5) : 0) + (!strong && !FIVE.has(pc) && !in4.has(pc) ? .9 : 0) + r() * 1.05;
        if (end) cost += pc === mod(tones[0], 12) ? 0 : pc === mod(tones[2], 12) ? 1 : 3; if (cost < least) { least = cost; best = m; }
      }
      same = best === last ? same + 1 : 0; last = best; cell.push([at, long, best]);
    });
    out.push(cell);
  }
  return out;
}
export interface Tune { /** What all of it is worked out from */ seed: number; place: string | null; /** The key's own note, in the octave below the middle of a piano */ key: number; round: Round; groove: Groove; verse: Cell[]; chorus: Cell[] }
/** Not too high for the voices, not too low for a telephone */
const KEYS = [48, 50, 51, 53, 43, 45, 46, 49, 44];
/** The song's own tune, from the first kiss in it: where the two thumbs lay, whose was first, and how long it waited */
export const tuneOf = (k: Pick<Kiss, 'at' | 'first' | 'wait'>, place?: string | null): Tune => tuneFrom(seedOf(k), place);
export function tuneFrom(seed: number, place?: string | null): Tune { const [round, groove] = roundAt(place); return { seed, place: place ?? null, key: KEYS[seed % KEYS.length], round, groove, verse: write(seed, round, false), chorus: write(seed, round, true) }; }

// ---------- Who plays when ----------
/** How much of the orchestra is awake */
export type Stage = 'touch' | 'warm' | 'rise' | 'build' | 'full' | 'lift' | 'quiet';
/** While it's happening: four chords to six seconds, everybody, up a step after twelve, just the two of them again after eighteen, and round it goes */
export const stageAt = (i: number): Stage => (i < 4 ? (['touch', 'warm', 'rise', 'build'] as const)[i] : i < 8 ? 'full' : i < 12 ? 'lift' : (['quiet', 'full', 'lift'] as const)[Math.floor((i - 12) / 4) % 3]);
const near = (pc: number, to: number) => { let m = to - 6 + mod(pc - (to - 6), 12); if (m - to > 6) m -= 12; return m; };
interface With { /** Which chord of the kiss, or of the whole song when all of it's played */ i: number; /** Where in the round it is */ pos: number; stage: Stage; up: number; left: number; right: number; first: boolean; last: boolean }
/** Everything that's played over one chord */
function play(T: Tune, w: With): Note[] {
  const { stage } = w, out: Note[] = [], t0 = w.i * CHORD, step = ROUNDS[T.round][mod(w.pos, 8)], after = ROUNDS[T.round][mod(w.pos + 1, 8)], key = T.key + w.up, ch = CH[step].map(x => x + key), root = near(ch[0], 41), loud = stage === 'full' || stage === 'lift';
  // What would rub against the tune stays out of its way
  let tune: Cell = []; const rubs = (m: number, at: number, long: number) => tune.some(([x, l, n]) => { const d = Math.abs(key + 12 + n - m); return (d === 1 || d === 13 || d === 11 + 14) && at < x + l + .5 && at + long > x; });
  const add = (i: Inst, at: number, long: number, m: number, v: number, pan = 0, a?: number) => { if (i !== 'g' && m > 50 && !(i === 'p' && pan === .2) && !(i === 'v' && a === .03) && !(i === 'c' && pan === -.15) && rubs(m, at, long)) return; const h = i === 'p' || i === 'h' || i === 'g' ? (((out.length * 7919 + m * 131 + w.pos * 37) % 11) - 5) / 5 : 0; /* nobody plays like a clock */ out.push({ t: Math.max(0, t0 + at * STEP + (at ? h * .009 : Math.abs(h) * .004)), d: long * STEP, i, m, v: v * (1 + h * .07), ...(pan ? { pan } : {}), ...(a ? { a } : {}) }); };
  const pad = ch.slice(0, 3).map(x => near(x, 62)).sort((x, y) => x - y), color = near(ch[3], 66), open = [root, root + (mod(ch[2] - ch[0], 12)), root + 12 + mod(ch[1] - ch[0], 12), root + 12 + mod(ch[2] - ch[0], 12), root + 24];
  // The right hand has the tune
  const cell = (loud ? T.chorus : T.verse)[mod(w.pos, 8)], next = (loud ? T.chorus : T.verse)[mod(w.pos + 1, 8)][0]?.[2] ?? 12; tune = [...cell];
  if (w.right >= 3) { const [at, long, m] = cell[cell.length - 1]; if (long >= 4 && stage !== 'build') { const mid = [m, next].reduce((a, b) => a + b, 0) / 2, pass = [...SEVEN].map(x => near(x, Math.round(mid))).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0]; tune[tune.length - 1] = [at, long - 2, m]; tune.push([at + long - 2, 2, pass]); } }
  if (w.right >= 6) { const [at, long, m] = tune[0]; if (long >= 3) { tune[0] = [at, 1, m]; tune.splice(1, 0, [at + 1, 1, m + (FIVE.has(mod(m + 2, 12)) ? 2 : 3)], [at + 2, long - 2, m]); } }
  // The left hand: the round itself, broken up. A thumb that moves breaks it up more.
  const busy = w.left + (loud ? 2 : 0), hand = stage === 'touch' && busy < 3 ? [[0, 0], [2, 1], [4, 2], [6, 1]] : busy < 3 ? [[0, 0], [2, 1], [4, 2], [6, 3]] : busy < 6 ? [[0, 0], [1, 1], [2, 2], [3, 3], [4, 2], [5, 1], [6, 2], [7, 3]] : [[0, 0], [1, 1], [2, 2], [3, 4], [4, 3], [5, 2], [6, 4], [7, 3]], soft = stage === 'touch' ? .3 : stage === 'quiet' ? .34 : loud ? .46 : .38;
  for (const [at, k] of hand) add('p', at, stage === 'build' ? Math.min(k ? 4 : 8, 7.1 - at) : loud && k ? 4 : 8.4 - at, open[k], soft * (k === 0 ? 1.3 : at % 2 ? .72 : .92), -.22);
  if (loud) { add('p', 0, 6, root < 40 ? root : root - 12, .46, -.1); for (const at of [0, 3, 6]) for (const m of pad.slice(1)) add('p', at, 2.4, m + 12, at ? .27 : .36, .1); }
  const sing = stage === 'touch' ? .52 : stage === 'quiet' ? .62 : loud ? .6 : .56; for (const [at, long, m] of tune) {
    const n = key + 12 + m, held = stage === 'build' ? Math.min(long + 1.5, 7.1 - at) : long + 1.5; add('p', at, held, n, sing * (at === 0 ? 1.05 : at % 2 ? .82 : .92), .2);
    if (stage === 'rise' || stage === 'build') { if (long >= 3) add('g', at, 4, n + 12, .3, .35); }
    if (loud) { add('v', at, long + .6, n, .74, .12, .03); add('v', at, long + .6, n - 12, .36, -.25, .03); if (long >= 2) add('g', at, 5, n + 12 > 98 ? n : n + 12, .4, .35); if (stage === 'lift' && n + 12 <= 92) add('p', at, long + 1, n + 12, .34, .3); }
    if (stage === 'quiet') add('c', at, long + .8, n - 12, .5, -.15, .05);
  }
  // The harp comes up behind them, and just before the sixth second it runs
  if (stage === 'warm' || stage === 'rise' || loud) { const up = [open[1], open[2], open[3], open[4], ...open.slice(1, 5).map(x => x + 12)].map(x => (x < 47 ? x + 12 : x)), v = stage === 'warm' ? .26 : .33; for (let k = 0; k < 8; k++) add('h', k, 5, Math.min(91, up[loud ? [0, 2, 4, 6, 7, 5, 3, 1][k] : k]), v * (k % 2 ? .8 : 1), .45 - k * .05); }
  if (stage === 'build') { const run = Array.from({ length: 36 }, (_, k) => key + k).filter(m => SEVEN.has(mod(m - key, 12))).slice(3, 17); run.forEach((m, k) => add('h', 2.8 + (k * 4.4) / run.length, 3, m, .2 + .38 * (k / run.length), -.4 + .8 * (k / run.length))); }
  // Bows
  if (stage !== 'touch' && stage !== 'quiet') { const v = stage === 'warm' ? .34 : stage === 'rise' ? .42 : stage === 'build' ? .6 : .56; add('c', 0, stage === 'build' ? 7.1 : 8.6, root, v, -.25, stage === 'warm' ? .5 : .12); if (loud) add('c', 0, 8.6, root + 12, .26, -.3, .12); }
  if (stage === 'rise' || stage === 'build' || loud) { const v = stage === 'rise' ? .3 : stage === 'build' ? .52 : .28, held = stage === 'build' ? 7.1 : 8.8; pad.forEach((m, k) => { if (!loud || k !== 1) add(k === 0 ? 'a' : 'v', 0, held, m, v, [-.45, .15, .5][k], stage === 'rise' ? .8 : .2); }); if (stage === 'build') add('v', 0, held, color + 12, v * .6, .55, .7); }
  // Twelve voices
  if (loud) { for (const [k, m] of [near(ch[0], 62), near(ch[1], 67), near(ch[2], 72)].entries()) add('o', 0, 8.6, m, stage === 'lift' ? .56 : .46, [-.6, 0, .6][k], .1); } if (stage === 'quiet') { add('o', 0, 8.8, near(ch[0], 58), .3, -.4, .4); add('o', 0, 8.8, near(ch[2], 65), .3, .4, .4); }
  // What it all leads to
  if (stage === 'build') { add('rise', 7.4 - 1.44 / STEP, 7.6, 0, .85); add('t', 0, 7.1, near(CH[step][0] + key, 50), .5, 0, .6); for (const at of [0, 2, 4, 5, 6, 6.6]) add('heart', at, 1, 0, .4 + at * .07); }
  if (w.first && loud) { add('crash', 0, 16, 0, .8, .2); add('t', 0, 3, near(ch[0], 50), .6); }
  if (loud) {
    const bass = near(ch[0], 36), to = near(CH[after][0] + key, 36); for (const [at, long, m] of T.groove === 'bossa' ? [[0, 5.4, bass], [6, 2, near(ch[2], bass)]] : T.groove === 'afro' ? [[0, 2.6, bass], [3, 2.6, bass], [6, 2, near(ch[2], bass)]] : [[0, 4.8, bass], [5, 1, bass], [6, 2, w.last ? bass : Math.abs(to - bass) > 5 ? bass : to]]) add('sub', at, long, m, .8);
    const D: Record<Groove, [Inst, number, number][]> = {
      pop: [['kick', 0, 1], ['kick', 5, .62], ['clap', 4, .9], ['hat', 0, .6], ['hat', 2, .8], ['hat', 4, .6], ['open', 6, .7]], soft: [['kick', 0, .95], ['kick', 3, .5], ['clap', 4, .62], ['hat', 2, .6], ['hat', 6, .6], ['shak', 1, .5], ['shak', 5, .5]],
      bossa: [['kick', 0, .85], ['kick', 3, .5], ['kick', 4, .7], ['kick', 7, .45], ['clap', mod(w.pos, 2) ? 2 : 0, .34], ['clap', mod(w.pos, 2) ? 4 : 3, .4], ['clap', mod(w.pos, 2) ? 7 : 6, .34]], afro: [['kick', 0, 1], ['kick', 4, .8], ['clap', 3, .6], ['clap', 6, .7], ['hat', 2, .6], ['open', 6, .5]],
    };
    for (const [i, at, v] of D[T.groove]) add(i, at, 1, 0, v, i === 'hat' || i === 'open' ? .25 : 0); for (let k = 0; k < 8; k++) if (T.groove !== 'soft' && (stage === 'lift' || k % 2 === 0)) add('shak', k, 1, 0, k % 2 ? .5 : .7, -.3);
  }
  if (stage === 'touch' || stage === 'quiet') { add('heart', 0, 1, 0, .5); add('heart', 1.2, 1, 0, .3); }
  return out;
}
/** Which second's moves a chord is played from: the last whole one before it, so it's known in time and the same afterwards */
const shook = (w: readonly number[], i: number, or = 0): number => { const s = Math.floor(i * CHORD - .25) - 1; return s < 0 ? or : w[Math.min(w.length - 1, s)] ?? or; };
/** What's played over the chord `i` of a kiss that began `from` chords into the song */
export const chordOf = (T: Tune, k: Pick<Kiss, 'shake'>, i: number, from: number): Note[] => { const stage = stageAt(i), first = i === 0 || stageAt(i - 1) !== stage; return play(T, { i, pos: from + i, stage, up: i >= 8 ? 2 : 0, left: shook(k.shake[0], i), right: shook(k.shake[1], i), first, last: false }); };
/** One thumb down: a note that waits for the other one's. The second one's answers it, and that's where the song begins. */
export const touchOf = (T: Tune, side: 0 | 1, from: number): Note[] => { const ch = CH[ROUNDS[T.round][mod(from, 8)]].map(x => x + T.key); return [{ t: 0, d: 2.4, i: 'p', m: side ? near(ch[1], 67) : near(ch[0], 53), v: .5, pan: side ? .3 : -.3 }]; };
/** The first thumb is up. It stops where it is, on a chord that isn't the end, and that's left standing in the room. `grand`: everybody was in. */
export function tailOf(T: Tune, at: number, pos: number, up: number, grand: boolean): Note[] {
  const ch = CH[ROUNDS[T.round][mod(pos, 8)]].map(x => x + T.key + up), root = near(ch[0], 41), rest = [root, near(ch[2], 53), near(ch[1], 60), near(ch[2], 65), near(ch[3], 70), near(ch[0], 77)], out: Note[] = rest.map((m, k) => ({ t: at + k * .055, d: 3, i: 'p', m, v: k ? .4 : .55, pan: -.3 + k * .12 }));
  rest.slice(2).forEach((m, k) => out.push({ t: at + .12 + k * .1, d: 2.4, i: 'h', m: m > 78 ? m : m + 12, v: .34, pan: .4 - k * .15 })); out.push({ t: at + .55, d: 2, i: 'g', m: near(ch[1], 88), v: .3, pan: .3 }, { t: at, d: 1.7, i: 'c', m: root, v: .36, a: .05, pan: -.25 }); if (grand) for (const m of rest.slice(1, 4)) out.push({ t: at, d: 1.9, i: 'o', m: m + (m < 55 ? 12 : 0), v: .36, a: .05 });
  return out;
}
/** Chords in a kiss, as the song counts them: a second and a half each, and never none */
export const chordsIn = (ms: number): number => Math.max(1, Math.round(ms / 1000 / CHORD));
/** All of one kiss, the way it was when it happened */
export function scoreOf(k: Kiss, T: Tune, from: number): { notes: Note[]; secs: number } {
  const secs = k.ms / 1000, notes: Note[] = []; let i = 0; for (; i * CHORD < secs; i++) notes.push(...chordOf(T, k, i, from).filter(n => n.t < secs - .02).map(n => ({ ...n, d: Math.min(n.d, secs - n.t + .06) }))); i = Math.max(0, i - 1);
  return { notes: [...notes, ...tailOf(T, secs, from + i, i >= 8 ? 2 : 0, i >= SIX)], secs: secs + 3.4 };
}

/** The same for a clip nobody has to wait for: a long one is cut the way a film would cut it, twelve seconds, a run-up while the seconds fly past, and the end of it.
 *  `at`: how far into the kiss it is so many seconds into the clip. */
export const WHOLE = 16.5;
export function clipOf(k: Kiss, T: Tune, from: number): { notes: Note[]; run: number; at: (s: number) => number } {
  const secs = k.ms / 1000; if (secs <= WHOLE) return { notes: scoreOf(k, T, from).notes, run: secs, at: s => Math.min(s, secs) }; const last = Math.floor(secs / CHORD) - 1, notes: Note[] = []; for (let i = 0; i < 8; i++) notes.push(...chordOf(T, k, i, from));
  notes.push(...play(T, { i: 8, pos: from + 8, stage: 'build', up: 0, left: 2, right: 0, first: true, last: false })); for (const [n, i] of [9, 10].entries()) notes.push(...play(T, { i, pos: from + last - 1 + n, stage: 'lift', up: 2, left: shook(k.shake[0], last), right: shook(k.shake[1], last), first: !n, last: n === 1 }));
  return { notes: [...notes, ...tailOf(T, WHOLE, from + last, 2, true)], run: WHOLE, at: s => { if (s <= 12) return s; if (s >= 13.5) return Math.min(secs, secs - 3 + (s - 13.5)); const x = (s - 12) / 1.5; return 12 + x * x * (3 - 2 * x) * (secs - 15); } };
}

// ---------- All of them together ----------
/** How a song goes, in lines of six seconds: three minutes and twenty-four seconds of kissing. What's named is what they're told is coming. */
export type Part = 'intro' | 'verse' | 'chorus' | 'second' | 'again' | 'bridge' | 'last' | 'end';
const FORM: [part: Part | null, lines: number, stages: readonly Stage[]][] = [['intro', 2, ['touch', 'touch', 'warm', 'warm']], ['verse', 4, ['warm', 'warm', 'rise', 'rise']], [null, 2, ['rise', 'rise', 'rise', 'build']], ['chorus', 4, ['full']], ['second', 4, ['rise']], [null, 2, ['rise', 'rise', 'rise', 'build']], ['again', 4, ['full']], ['bridge', 4, ['quiet']], ['last', 6, ['lift']], ['end', 2, ['quiet', 'quiet', 'touch', 'touch']]];
export const LONG = FORM.reduce((n, x) => n + x[1], 0) * LINE;
/** What's played `p` chords into a song: a very long kiss goes round the choruses until it's over */
export function partAt(p: number): { part: Part | null; stage: Stage; first: boolean } { let at = 0; for (const [part, lines, stages] of FORM) { const n = lines * LINE; if (p < at + n) { const q = p - at; return { part, stage: q === n - 1 && stages[0] === 'quiet' && part === 'bridge' ? 'build' : stages.length === 4 ? stages[part === 'verse' || part === 'intro' || part === 'end' ? Math.min(3, Math.floor(q / (n / 4))) : q >= n - 1 ? 3 : 0] : stages[0], first: q === 0 }; } at += n; } const q = p - LONG; return { part: 'last', stage: Math.floor(q / 16) % 2 ? 'quiet' : 'lift', first: q % 16 === 0 }; }
/** What comes next, and in how many seconds. Null: this one's finished. */
export function nextOf(chords: number): { part: Part; secs: number } | null { let at = 0; for (const [part, lines] of FORM) { if (part && part !== 'end' && at > chords) return { part, secs: (at - chords) * CHORD }; at += lines * LINE; } return chords < LONG ? { part: 'end', secs: (LONG - chords) * CHORD } : null; }

/** What's named, in the order a song has it: the same order as `more` in src/i18n/ui/kiss.ts */
export const PARTS: readonly Part[] = ['verse', 'chorus', 'second', 'again', 'bridge', 'last', 'end'];
export const minutes = (secs: number): string => { const s = Math.round(secs); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export interface Sung { kiss: Kiss; at: number; place?: string | null; id?: string; /** Whose phone it was */ owner?: string }
export interface Song { /** The how manieth */ n: number; sung: Sung[]; /** So far */ chords: number; done: boolean; tune: Tune }
/** Their kisses, oldest first, as the songs they make: a new one begins with the first kiss after the last one was finished */
export function songsOf(all: readonly Sung[], place?: string | null): Song[] {
  const out: Song[] = []; let now: Song | null = null; for (const s of [...all].sort((a, b) => a.at - b.at)) { if (!now || now.done) { now = { n: out.length + 1, sung: [], chords: 0, done: false, tune: tuneOf(s.kiss, s.place ?? place) }; out.push(now); } now.sung.push(s); now.chords += chordsIn(s.kiss.ms); now.done = now.chords >= LONG; } return out;
}
/** Where the next kiss begins */
export const whereIn = (all: readonly Sung[]): { n: number; from: number; first: Kiss | null; place: string | null } => { const s = songsOf(all), l = s[s.length - 1]; return !l || l.done ? { n: s.length + 1, from: 0, first: null, place: null } : { n: l.n, from: l.chords, first: l.sung[0].kiss, place: l.sung[0].place ?? null }; };
/** What a kiss is played with: where it begins, and the tune, which a new song only has once both thumbs are down */
export interface Score { from: number; tune: (k: Pick<Kiss, 'at' | 'first' | 'wait'>) => Tune }
export function scoreFor(songs: readonly Song[], place: string | null): Score { const l = songs[songs.length - 1]; return l && !l.done ? { from: l.chords, tune: () => l.tune } : { from: 0, tune: k => tuneOf(k, place) }; }
/** A song from its first kiss to its last, played through: who's in when is the song's own, and what's played is still each kiss's */
export function wholeOf(s: Song): { notes: Note[]; secs: number; marks: { t: number; secs: number; sung: Sung }[] } {
  const notes: Note[] = [], marks: { t: number; secs: number; sung: Sung }[] = []; let p = 0; for (const x of s.sung) { const n = chordsIn(x.kiss.ms); marks.push({ t: p * CHORD, secs: n * CHORD, sung: x }); for (let i = 0; i < n; i++, p++) { const { part, stage, first } = partAt(p); notes.push(...play(s.tune, { i: p, pos: p, stage, up: part === 'last' || part === 'end' ? 2 : 0, left: shook(x.kiss.shake[0], i, 1), right: shook(x.kiss.shake[1], i, 1), first: first && (stage === 'full' || stage === 'lift'), last: p === s.chords - 1 })); } }
  const secs = p * CHORD, end = partAt(Math.max(0, p - 1)); return { notes: [...notes, ...tailOf(s.tune, secs, s.done ? homeOf(s.tune) : p - 1, end.part === 'last' || end.part === 'end' ? 2 : 0, end.stage === 'full' || end.stage === 'lift')], secs: secs + 3.6, marks };
}
/** Where in the round home is: what a song that's over ends on */
const homeOf = (T: Tune): number => { const r: readonly string[] = ROUNDS[T.round], i = r.findIndex(x => x === 'I' || x === 'Im'); return i < 0 ? r.lastIndexOf('vi') : i; };
