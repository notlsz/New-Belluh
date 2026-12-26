// How long their song is by now, and what it gets next (docs/kiss-song.md): "Your song is 1:12 long. 14 more seconds and it gets its chorus."
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/kiss';
import { CHORD, nextOf, type Part } from '../../lib/kiss/song';

const PARTS: readonly Part[] = ['verse', 'chorus', 'second', 'bridge', 'last', 'end'];
export const minutes = (secs: number): string => { const s = Math.round(secs); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export function useSongLine(): { long: (chords: number) => string; more: (chords: number) => string | null; whole: (n: number) => string } {
  const T = useUi(words), { f, num } = useI18n();
  return { long: c => f(T.song, { t: minutes(c * CHORD) }), whole: n => f(T.whole, { n: num(n) }), more: c => { const x = nextOf(c); return x ? f(T.more[Math.max(0, PARTS.indexOf(x.part))], { n: num(Math.max(2, Math.ceil(x.secs))) }) : null; } };
}
