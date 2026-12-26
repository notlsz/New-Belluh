// What the two of them said, a piece a day for the museum (docs/dont-say-it.md). Of a day with several the longest hangs: it says the most.
import { useEffect, useState } from 'react';
import type { Hung } from '../../lib/draw/walk';
import type { One } from '../../lib/draw/who';
import { ours, type OurSlip } from '../../services/word';

export const saidOf = (all: OurSlip[], me: string, them: string): Hung[] => {
  const by = new Map<string, OurSlip[]>(); for (const s of all) by.set(s.day, [...(by.get(s.day) ?? []), s]);
  return [...by].map(([day, list]) => { const s = [...list].sort((a, b) => b.quote.length - a.quote.length || b.at - a.at)[0]; return { id: `said:${day}`, day, text: s.quote, photo: null, who: s.me ? me : them, at: s.at, said: s.word, times: list.length }; });
};
export function useSaid(me: One | null, them: One | null, tick: number): Hung[] {
  const [x, set] = useState<Hung[]>([]); useEffect(() => { if (!me || !them) { set([]); return; } let off = false; void ours.all(them.id, null, 400).then(r => { if (!off && r) set(saidOf(r, me.name, them.name)); }).catch(() => {}); return () => { off = true; }; }, [me?.id, them?.id, them?.name, tick]); return x;
}
