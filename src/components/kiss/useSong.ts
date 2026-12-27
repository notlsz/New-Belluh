// The song the two of them are writing (docs/kiss-song.md): every kiss there's been, as the songs they make, and where the next one goes on.
import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../../i18n';
import { chordsIn, scoreFor, songsOf, tuneOf, type Score, type Song, type Sung, type Tune } from '../../lib/kiss/song';
import type { Kiss } from '../../lib/kiss/kiss';
import { kisses, type Hung } from '../../services/kiss';

export interface Singing { known: boolean; songs: Song[]; /** The one they're in the middle of, or have just finished */ now: Song | null; score: Score; /** What one of them was played with */ of: (h: Hung) => { tune: Tune; from: number }; /** One more, before the server has it */ add: (k: Kiss) => void; /** Was it on this one's phone? That's the left half. */ mine: (id: string | undefined) => boolean }
const sungOf = (h: Hung): Sung => ({ kiss: h.kiss, at: h.at, place: h.place, id: h.id, owner: h.owner });
/** What was there the last time anybody asked: a kiss doesn't wait for the server to know where it goes on */
let last: { who: string; all: Sung[] } | null = null;
export function useSong(me: string, them: string | null, tick = 0): Singing {
  const { place } = useI18n(), who = `${me}|${them ?? ''}`, [all, set] = useState<Sung[]>(() => (last?.who === who ? last.all : [])), [known, setKnown] = useState(last?.who === who), [again, bump] = useState(0), [mine, setMine] = useState<Sung[]>([]);
  useEffect(() => { const f = () => bump(n => n + 1); window.addEventListener('belluh:hung', f); return () => window.removeEventListener('belluh:hung', f); }, []);
  useEffect(() => { if (!me) return; let off = false; void kisses.every(them).then(r => { if (off || !r) return; const x = r.map(sungOf); last = { who, all: x }; set(x); setKnown(true); setMine(m => m.filter(k => !x.some(y => Math.abs(y.at - k.at) < 15_000 && y.kiss.ms === k.kiss.ms))); }).catch(() => {}); return () => { off = true; }; }, [who, tick, again]);
  return useMemo(() => {
    const songs = songsOf([...all, ...mine], place), now = songs[songs.length - 1] ?? null;
    return { known, songs, now, mine: id => { const o = id && all.find(s => s.id === id)?.owner; return !o || o === me; }, score: scoreFor(songs, place), add: k => setMine(m => [...m, { kiss: k, at: Date.now(), place }]), of: h => { for (const song of songs) { let from = 0; for (const s of song.sung) { if (s.id === h.id) return { tune: song.tune, from }; from += chordsIn(s.kiss.ms); } } return { tune: tuneOf(h.kiss, h.place ?? place), from: 0 }; } };
  }, [all, mine, known, place, me]);
}
