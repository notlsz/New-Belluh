// The kisses of the two of them as the museum hangs them (docs/kiss.md), one a day: of a day with several, the longest. Pure, so it's tested.
import type { Hung as OnWall } from '../draw/walk.ts';
import type { Hung } from '../../services/kiss.ts';

/** Of a day with several: a real one before one from afar (docs/afar.md), then the longest */
export const realFirst = (a: Hung, b: Hung): number => Number(typeof a.far === 'number') - Number(typeof b.far === 'number') || b.kiss.ms - a.kiss.ms;
export const wallOf = (all: Hung[]): OnWall[] => {
  const by = new Map<string, Hung[]>(); for (const k of all) by.set(k.day, [...(by.get(k.day) ?? []), k]);
  return [...by].map(([day, list]) => { const k = [...list].sort(realFirst)[0]; return { id: `kiss:${k.id}`, day, text: '', photo: null, who: '', at: k.at, kiss: k, times: list.length }; });
};
