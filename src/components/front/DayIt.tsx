// Right under the first screen, the question anybody can answer (docs/day.md): when did it start? The answer is a page away, and it's there in a second. What two people outlast falls in
// once somebody gets here.
import React, { useEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/dayFront';
import DateField from '../day/DateField';
import HeapView from '../word/HeapView';
import Title, { Lead } from './Title';
import { canBe } from '../../lib/day/count';
import { WAITING } from '../../lib/day/things';
import { TONES } from '../../lib/deck';
import { trackEvent } from '../../services/analytics';
import { go } from '../../lib/go';

const DayIt: React.FC = () => {
  const T = useUi(words), { date } = useI18n(), [d, setD] = useState(''), [no, setNo] = useState(false), [seen, setSeen] = useState(false), box = useRef<HTMLElement>(null);
  useEffect(() => { const el = box.current; if (!el || !('IntersectionObserver' in window)) { setSeen(true); return; } const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { setSeen(true); io.disconnect(); } }, { threshold: .3 }); io.observe(el); return () => io.disconnect(); }, []);
  // Behind the #, so no server is told a day (src/lib/day/link.ts)
  const show = (v: string) => { trackEvent('day_cta', { from: 'front' }); go(`/day#o=${v.replace(/-/g, '')}`); };
  return (
    <section ref={box} className="day-front page-x" style={{ background: TONES.butter.bg }} data-testid="day-front">
      <form onSubmit={e => { e.preventDefault(); if (canBe(d)) show(d); else setNo(true); }}>
        <Title>{T.ask}</Title><Lead className="mt-4 md:mt-6 text-slate-800 font-medium">{T.askB}</Lead>
        <div className="day-front-do"><DateField value={d} onChange={v => { setD(v); setNo(false); }} label={T.when} say={x => date(x, { year: 'numeric', month: 'long', day: 'numeric' })} /><button type="submit" className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="front-day-go">{T.go}</button></div>
        {no && <p className="day-no" role="alert">{T.no}</p>}
      </form>
      <div className="day-front-heap" aria-hidden="true">{seen && <HeapView ids={WAITING} pic={x => x} label="" />}</div>
    </section>
  );
};
export default DayIt;
