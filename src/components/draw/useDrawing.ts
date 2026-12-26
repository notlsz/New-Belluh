// Where today's drawing stands, for Home and for the museum (docs/draw-me.md)
import { useCallback, useEffect, useState } from 'react';
import { dateKey } from '../../lib/deck';
import { dayBefore } from '../../lib/jinx';
import type { DrawDay } from '../../lib/draw/day';
import { museum } from '../../services/museum';
import { wasUnveiled, type One } from '../../lib/draw/who';

export interface Drawing { day: string; today: DrawDay | null; before: DrawDay | null; /** The one that's open, by its day */ open: string | null }
export function useDrawing(me: One, them: One | null, tick: number, now = new Date()) {
  const day = dateKey(now), [x, setX] = useState<{ today: DrawDay | null; before: DrawDay | null }>({ today: null, before: null }), [open, setOpen] = useState<string | null>(null), [n, setN] = useState(0), [known, setKnown] = useState(!them);
  useEffect(() => {
    if (!them) { setX({ today: null, before: null }); setKnown(true); return; } let off = false; const names = { me: me.name, them: them.name };
    Promise.all([museum.day(day, them.id, names), museum.day(dayBefore(day), them.id, names)]).then(([today, before]) => { if (!off) { setX({ today, before }); setKnown(true); } }).catch(() => { if (!off) setKnown(true); }); return () => { off = true; };
  }, [them?.id, them?.name, me.name, day, tick, n]);
  const put = useCallback((d: string, s: DrawDay) => setX(o => (d === day ? { ...o, today: s } : { ...o, before: s })), [day]);
  /** Yesterday's, both there, and nobody here has pulled the cloth yet */
  const late = x.before?.mine && x.before.theirs && x.before.theirs.price === null && !wasUnveiled(me.id, dayBefore(day)) ? dayBefore(day) : null;
  return { day, ...x, known, late, open, setOpen, put, again: () => setN(v => v + 1) };
}
