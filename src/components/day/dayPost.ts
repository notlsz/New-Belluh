// The day as something to post (docs/day.md): the number with everything they've outlasted under it and, in the week of New Year's Eve, which day the new year begins on. The same from
// /day and from Home.
import { left, newYear } from '../../lib/day/count';
import { outlasted } from '../../lib/day/things';
import { webOrigin } from '../../lib/address';
import { dayNumber, TONES } from '../../lib/deck';
import type { Say } from './useSay';
import type { usePost } from './usePost';

export function dayPost(say: Say, post: ReturnType<typeof usePost>, start: Date): { label: string; go: () => void } {
  const { W, N, f, num, at, place } = say, n = dayNumber(start) ?? 1, eve = newYear(start), line = eve && f(W.eve, { year: say.year(eve.on), n: num(eve.n) }), rest = f(W.left, { n: num(left(n)) });
  const go = () => void post.go(eve ? 'new-year' : `day-${n}`, `${line || `${say.day(n)}. ${rest}`} ${webOrigin()}${at('/day')}`, async k => {
    const all = outlasted(n, place, N), last = all[all.length - 1], pics = all.map(t => t.pic), draw = await import('../../lib/day/print');
    return line ? draw.linePicture({ ...k, line, pics, bg: TONES.butter.bg }) : draw.countPicture({ ...k, day: say.day(n), left: rest, than: last ? f(W.than, { thing: last.name }) : W.early, pics, bg: TONES.sky.bg });
  });
  return { label: post.busy ? post.label : line || post.label, go };
}
