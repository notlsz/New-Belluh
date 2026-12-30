// The day they're on (docs/day.md): it runs up to it from day 1, and everything the two of them have outlasted on the way falls into a heap. A tap on one says what it was.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import HeapView from '../word/HeapView';
import Phrased from '../Phrased';
import { ems } from '../../lib/ems';
import { buzz } from '../../lib/buzz';
import { calm } from '../../lib/useSeen';
import { left } from '../../lib/day/count';
import { known, nextUp, outlasted } from '../../lib/day/things';
import type { Say } from './useSay';

/** Slowly at first, the way the first days go, and slowly again when it arrives */
const at = (t: number) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const Count: React.FC<{ say: Say; n: number; /** It's been said before: nothing runs */ still?: boolean; h1?: boolean; children?: React.ReactNode; onDone?: () => void }> = ({ say, n, still, h1 = true, children, onDone }) => {
  const { W, N, f, num, place } = say, [now, setNow] = useState(still ? n : 1), [tapped, setTapped] = useState<string | null>(null), done = useRef(onDone), all = useMemo(() => outlasted(n, place, N), [n, place, N]), next = useMemo(() => nextUp(n, place, N), [n, place, N]); done.current = onDone;
  useEffect(() => {
    if (still || n < 3 || calm()) { setNow(n); done.current?.(); return; }
    let run = 0; const long = Math.min(3400, 1100 + Math.log10(n) * 620), from = performance.now();
    const step = (t: number) => { const p = Math.min(1, (t - from) / long); setNow(Math.max(1, Math.round(1 + (n - 1) * at(p)))); if (p < 1) run = requestAnimationFrame(step); else { buzz(18); done.current?.(); } }; run = requestAnimationFrame(step); return () => cancelAnimationFrame(run);
  }, [n, still]);
  // What's still ahead lies there too, faintly: the next one, and three of them before there's anything else
  const coming = useMemo(() => known(place, N).filter(t => t.days >= n).slice(0, all.length < 2 ? 3 : 1), [n, place, N, all]), pale = useMemo(() => new Set(coming.map(t => t.id)), [coming]), pics = useMemo(() => new Map([...all, ...coming].map(t => [t.id, t.pic])), [all, coming]);
  const past = all.filter(t => t.days < now), here = now === n, H = h1 ? 'h1' : 'h2', said = say.day(n), one = tapped ? all.find(t => t.id === tapped) : past[past.length - 1];
  return (
    <div className="day-in is-count">
      <div className="day-top">
        <H className="day-big font-display" style={{ ['--ems' as any]: ems(said).toFixed(2) }} aria-label={said} data-testid="day-n" data-n={n}><span aria-hidden="true">{say.day(now)}</span></H>
        <p className="day-left" data-testid="day-left">{f(W.left, { n: num(left(now)) })}</p>
      </div>
      <p className="day-than font-display" aria-live={here ? 'polite' : 'off'} data-testid="day-than"><span>{one ? <Phrased text={f(W.than, { thing: one.name })} /> : here ? W.early : '\u00a0'}</span></p>
      <div className="day-heap"><HeapView ids={[...past, ...(here ? coming : [])].map(t => t.id)} pic={id => pics.get(id) ?? ''} faint={id => pale.has(id)} label={past.map(t => t.name).join(', ')} onTap={id => setTapped(pale.has(id) ? null : id)} /></div>
      {next && <p className="day-next" style={{ visibility: here ? 'visible' : 'hidden' }} data-testid="day-next">{next.days === 1 ? f(W.nextOne, { thing: next.thing.name }) : f(W.next, { n: num(next.days), days: say.days(next.days), thing: next.thing.name })}</p>}
      <div className="day-low" style={{ visibility: here ? 'visible' : 'hidden' }}>{children}</div>
    </div>
  );
};
export default Count;
