// What's kept of a kiss (docs/kiss.md): how long both thumbs lay on the heart, whose was there first, who let go first, and how still each of them was.
// One short line of text, so it fits behind a link, in the database and on a phone. Pure, so it's tested (tests/kiss.test.ts).

/** Not everybody's is a kiss: a hug, or a hand in the other one's, is timed and drawn the same way */
export type Act = 'kiss' | 'hug' | 'hands';
export const ACTS: readonly Act[] = ['kiss', 'hug', 'hands'];
/** Left or right thumb, the way the two halves of the screen lie */
export type Side = 0 | 1;
export interface Kiss {
  /** How long both thumbs were down, in thousandths of a second */ ms: number; act: Act;
  /** Whose thumb was there first, and how long it waited alone */ first: Side | null; wait: number;
  /** Who let go first. Null: both at once, or nobody held anything (it was started and stopped with a tap). */ let: Side | null;
  /** Where on its half each thumb lay, -8 to 8 from where it's drawn */ at: [[number, number], [number, number]];
  /** How much each thumb moved, second by second, 0 to 9 */ shake: [number[], number[]];
  /** Held from afar, a thumb each on two phones (docs/afar.md): how many days it had been since their last one in the same room. That's how far apart its two halves are, until the
   *  next one closes it. Not there when both thumbs were on one phone. */ far?: number;
}
/** Longer than this makes no difference to how wide a gap is */
export const FARTHEST = 999;
/** Shorter than this was a tap. Longer than ten minutes, and somebody put the phone down. */
export const LEAST = 500, MOST = 600_000, KEPT = 99;
const c36 = (n: number, a: number, b: number) => Math.max(a, Math.min(b, Math.round(n))).toString(36);
const side = (s: Side | null) => (s === null ? 2 : s), sideOf = (c: string): Side | null => (c === '0' ? 0 : c === '1' ? 1 : null);
const digits = (a: number[], n: number) => Array.from({ length: n }, (_, i) => Math.max(0, Math.min(9, Math.round(a[i] ?? 0)))).join('');

export function write(k: Kiss): string {
  const n = Math.max(1, Math.min(KEPT, Math.ceil(k.ms / 1000)));
  return ['k1', c36(k.ms, 1, MOST), `${ACTS.indexOf(k.act)}${side(k.first)}${side(k.let)}`, c36(k.wait / 100, 0, 9999), k.at.flat().map(v => c36(v + 8, 0, 16)).join(''), digits(k.shake[0], n), digits(k.shake[1], n), ...(k.far === undefined ? [] : [c36(k.far, 0, FARTHEST)])].join('-');
}
const LINE = /^k1-([0-9a-z]{1,4})-([0-2])([0-2])([0-2])-([0-9a-z]{1,3})-([0-9a-g]{4})-(\d{1,99})-(\d{1,99})(?:-([0-9a-z]{1,2}))?$/;
/** Null for anything that isn't one of ours. What's read here may have come from a stranger. */
export function read(line: unknown): Kiss | null {
  const m = typeof line === 'string' ? LINE.exec(line) : null; if (!m) return null; const ms = parseInt(m[1], 36), at = [...m[6]].map(c => parseInt(c, 36) - 8);
  if (!(ms >= LEAST && ms <= MOST) || at.some(v => v > 8)) return null;
  return { ms, act: ACTS[+m[2]], first: sideOf(m[3]), let: sideOf(m[4]), wait: parseInt(m[5], 36) * 100, at: [[at[0], at[1]], [at[2], at[3]]], shake: [[...m[7]].map(Number), [...m[8]].map(Number)], ...(m[9] === undefined ? {} : { far: Math.min(FARTHEST, parseInt(m[9], 36)) }) };
}
/** Whole seconds: a ring each, and what's owed is paid by the second. Never less than one: a quick one is still one. */
export const whole = (ms: number): number => Math.max(1, Math.floor(ms / 1000));
/** How long, as said out loud: which of the seven lines goes with it (`long` in src/i18n/ui/kiss.ts) */
export const band = (ms: number): number => [1500, 3000, 6000, 10_000, 20_000, 60_000].findIndex(x => ms < x) + 1 || 7;

export type Fact = { say: 'let' | 'wait' | 'moved' | 'still'; who: Side; n?: number } | { say: 'both' };
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
/** What's true about this one and worth a line under it, the best first. About thumbs, never about how anybody kisses. */
export function factsOf(k: Kiss): Fact[] {
  const [a, b] = [mean(k.shake[0]), mean(k.shake[1])], out: Fact[] = [], most: Side = a >= b ? 0 : 1, least: Side = a >= b ? 1 : 0, hi = Math.max(a, b), lo = Math.min(a, b);
  if (k.let !== null) out.push({ say: 'let', who: k.let }); else if (k.first !== null) out.push({ say: 'both' });
  if (k.first !== null && k.wait >= 3000) out.push({ say: 'wait', who: k.first, n: Math.round(k.wait / 1000) });
  if (k.ms >= 3000 && hi >= 4.5 && hi - lo >= 1.5) out.push({ say: 'moved', who: most });
  else if (k.ms >= 5000 && lo < .35 && hi - lo >= .8) out.push({ say: 'still', who: least });
  return out;
}

/** One that began in one year and ended in the next, on this clock: only on New Year's Eve, and only by those who were at it at midnight */
export const yearsOf = (end: number, ms: number): [number, number] | null => { const a = new Date(end - ms).getFullYear(), b = new Date(end).getFullYear(); return a < b ? [a, b] : null; };
