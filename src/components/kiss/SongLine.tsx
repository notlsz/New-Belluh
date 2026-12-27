// How long their song is by now, and what it gets next (docs/kiss-song.md): "Your song is 1:12 long. 14 more seconds and it gets its chorus."
import React from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/kiss';
import { CHORD, minutes, nextOf, PARTS } from '../../lib/kiss/song';

export function useSongLine(): { long: (chords: number) => string; more: (chords: number) => string | null; whole: (n: number) => string } {
  const T = useUi(words), { f, num } = useI18n();
  return { long: c => f(T.song, { t: minutes(c * CHORD) }), whole: n => f(T.whole, { n: num(n) }), more: c => { const x = nextOf(c); return x ? f(T.more[Math.max(0, PARTS.indexOf(x.part))], { n: num(Math.max(2, Math.ceil(x.secs))) }) : null; } };
}
/** Both, a line each: how long it is, and what's next. Null for `next` once it's finished. */
export const TwoLines: React.FC<{ long: string; next: string | null }> = ({ long, next }) => <><span className="block">{long}</span>{next && <span className="kiss-next block">{next}</span>}</>;
