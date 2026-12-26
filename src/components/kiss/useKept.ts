// The song of a phone with no account on it (docs/kiss-song.md): made of the kisses it keeps until they're in somebody's Belluh (src/lib/kiss/keep.ts), so tomorrow's goes on where
// today's stopped without anybody having signed up. Nothing here knows about accounts, because the public pages use it.
import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../../i18n';
import { kept } from '../../lib/kiss/keep';
import { read, type Kiss } from '../../lib/kiss/kiss';
import { scoreFor, songsOf, type Score, type Song, type Sung } from '../../lib/kiss/song';

export function useKept(): { songs: Song[]; score: Score; add: (k: Kiss) => void } {
  const { place } = useI18n(), [sung, set] = useState<Omit<Sung, 'place'>[]>([]);
  useEffect(() => { set(kept().flatMap(k => { const kiss = read(k.line); return kiss ? [{ id: k.id, at: k.at, kiss }] : []; })); }, []);
  return useMemo(() => { const songs = songsOf(sung, place); return { songs, score: scoreFor(songs, place), add: kiss => set(x => [...x, { at: Date.now(), kiss }]) }; }, [sung, place]);
}
