// Two works by people who can't draw, on a wall (docs/draw-me.md): each is drawn again, line by line, whenever it comes into view. The pen is
// fetched only then. Somebody who has put their names on the page finds them on the plaques.
import React, { useEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/drawFront';
import { Framed } from './Framed';
import PlaqueCard from './PlaqueCard';
import { useTwo } from '../../lib/two';
import { calm } from '../../lib/useSeen';
import type { Drawing } from '../../lib/draw/ink';

type Pen = { Paper: typeof import('./Paper').Paper; speed: (d: Drawing) => number; works: [Drawing, Drawing] };
let pen: Promise<Pen> | null = null;
const fetchPen = () => (pen ??= Promise.all([import('./Paper'), import('../../lib/draw/ink'), import('../../lib/draw/samples')]).then(([p, i, s]) => ({ Paper: p.Paper, speed: d => p.speedFor(d, 4.6), works: [i.unpack(s.maya)!, i.unpack(s.dan)!] as [Drawing, Drawing] })));
/** What the two are: how long each took, and the number in its note (scripts/art/doodles.mjs prints them; tests/draw.test.ts holds them to it) */
export const HANGS = [{ s: 10, n: 17 }, { s: 8, n: 5 }] as const;
const COLORS = [{ frame: '#ff9dbb', paper: '#fff7fb' }, { frame: '#8fbdf5', paper: '#f6faff' }] as const;

const Hanging: React.FC<{ className?: string }> = ({ className = '' }) => {
  const T = useUi(words), { f, num } = useI18n(), two = useTwo(), ref = useRef<HTMLDivElement>(null), [ink, setInk] = useState<Pen | null>(null), [take, setTake] = useState(0), [told, setTold] = useState(true);
  const me = two?.me || 'Dan', them = two?.them || 'Maya', names = [{ muse: them, artist: me }, { muse: me, artist: them }];
  useEffect(() => {
    const el = ref.current; if (!el || typeof IntersectionObserver === 'undefined') return; let t = 0, on = false;
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); void fetchPen().then(setInk).catch(() => {}); } }, { rootMargin: '700px 0px' });
    const again = () => { if (!on || calm()) return; setTold(false); setTake(n => n + 1); t = window.setTimeout(() => { setTold(true); t = window.setTimeout(again, 6500); }, 4700); };
    const seen = new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { clearTimeout(t); t = window.setTimeout(again, 250); } else if (!on) clearTimeout(t); }, { threshold: .35 });
    near.observe(el); seen.observe(el); return () => { near.disconnect(); seen.disconnect(); clearTimeout(t); };
  }, []);
  return (
    <div ref={ref} className={`hanging ${className}`} data-testid="hanging">
      {([0, 1] as const).map(i => (
        <figure key={i} className="hanging-one">
          <Framed color={COLORS[i].frame} paper={COLORS[i].paper}>{ink && <ink.Paper drawing={ink.works[i]} play={take ? ink.speed(ink.works[i]) : 0} take={take} />}</Framed>
          <figcaption className={`hanging-say ${told ? '' : 'is-quiet'}`}><PlaqueCard small title={T.quotes[i]} by={f(T.by, names[i])} how={f(T.how, { s: num(HANGS[i].s) })} note={f(T.notes[i], { n: num(HANGS[i].n) })} sold={i ? null : T.sold} /></figcaption>
        </figure>
      ))}
    </div>
  );
};
export default Hanging;
