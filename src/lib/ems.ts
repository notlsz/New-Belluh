// How wide a line is when set in Belluh Display, measured in its own type size (em): the font's real widths, with the
// headline's tight spacing. It lets a headline be as large as each language allows, before anything is drawn.
const WIDTH: Record<string, number> = Object.fromEntries('a43b49c40d48e42f29g47h50i25j25k47l25m77n50o47p49q48r34s38t28u49v41w64x45y43z42A54B58C56D61E55F50G60H66I29J29K63L51M82N62O62P56Q62R61S51T61U62V59W83X63Y60Z58 16.19,19’23!20?40-47'
  .match(/\D\d\d/g)!.map(x => [x[0], +x.slice(1) / 100]));

/** Hebrew, Arabic, Hindi, Bengali and Thai: letters that hold on to each other, or carry marks over and under them. None of them may be taken apart. */
export const TIED = /[\u0590-\u0eff]/;
/** An accent takes no width of its own, nor does an invisible joiner; a Japanese, Chinese or Korean character is a square */
export const ems = (line: string) => [...line.normalize('NFC').replace(/\u2060/g, '').replace(/\u00a0/g, ' ')].reduce((n, c) => n + (c > '\u2e7f' ? 1 : TIED.test(c) ? (/\p{M}/u.test(c) ? 0 : c < '\u0600' ? .56 : c < '\u0780' ? .5 : c > '\u0dff' ? .62 : .68) : (WIDTH[c] ?? WIDTH[c.normalize('NFD')[0]] ?? 0.5) - 0.028), 0);
/** The longest of them, for a headline of several lines, with a hair to spare for pairs that sit further apart */
export const widest = (lines: string[]) => (Math.max(1, ...lines.map(ems)) * 1.025).toFixed(2);
/** The width a headline needs when it may take two lines: the best place to break it, between words or, in Japanese and
 *  Chinese, after a pause (they have no spaces; without a pause in a good place, a bit over half of it). A short one stays
 *  on one line. */
export function folded(s: string, short = 8): string {
  const square = /[\u3040-\u30ff\u4e00-\u9fff]/.test(s) && !/[\uac00-\ud7af]/.test(s), whole = ems(s), parts = s.split(square ? /(?<=[、。，！？])/ : /(?<= )/);
  if (whole <= short) return (whole * 1.025).toFixed(2);
  const best = Math.min(...parts.slice(1).map((_, i) => Math.max(ems(parts.slice(0, i + 1).join('').trim()), ems(parts.slice(i + 1).join('')))));
  return (Math.max(5, best <= Math.max(8, whole * 0.66) ? best : square ? whole * 0.6 : Math.min(best, whole)) * 1.03).toFixed(2);
}
