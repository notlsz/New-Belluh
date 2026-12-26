// The kisses of the two of them for the museum (docs/kiss.md), one a day: of a day with several, the longest hangs.
import { useEffect, useState } from 'react';
import type { Hung as OnWall } from '../../lib/draw/walk';
import type { One } from '../../lib/draw/who';
import { kisses, type Hung } from '../../services/kiss';

export const wallOf = (all: Hung[]): OnWall[] => { const by = new Map<string, Hung[]>(); for (const k of all) by.set(k.day, [...(by.get(k.day) ?? []), k]); return [...by].map(([day, list]) => { const k = [...list].sort((a, b) => b.kiss.ms - a.kiss.ms)[0]; return { id: `kiss:${k.id}`, day, text: '', photo: null, who: '', at: k.at, kiss: k, times: list.length }; }); };
export function useHung(me: One | null, them: One | null, tick: number): { wall: OnWall[]; n: number } {
  const [x, set] = useState<{ wall: OnWall[]; n: number }>({ wall: [], n: 0 }), [again, bump] = useState(0);
  useEffect(() => { const f = () => bump(n => n + 1); window.addEventListener('belluh:hung', f); return () => window.removeEventListener('belluh:hung', f); }, []);
  useEffect(() => { if (!me) { set({ wall: [], n: 0 }); return; } let off = false; void kisses.all(them?.id ?? null, null, 400).then(r => { if (!off && r) set({ wall: wallOf(r), n: r.length }); }).catch(() => {}); return () => { off = true; }; }, [me?.id, them?.id, tick, again]);
  return x;
}
