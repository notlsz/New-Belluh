// Both have said it (docs/day.md): two days on two halves of a screen, and how far apart they are. The first one to have been in a relationship is on the left or the right
// of it, wherever they'd be; nobody's told off, and what it costs is paid with a kiss.
import React, { useEffect, useState } from 'react';
import Phrased from '../Phrased';
import { ems } from '../../lib/ems';
import { buzz } from '../../lib/buzz';
import { calm } from '../../lib/useSeen';
import { actAt } from '../../lib/kiss/where';
import { apart, seconds } from '../../lib/day/count';
import { firstOf, type Both } from '../../lib/day/link';
import { localDate } from '../../lib/deck';
import type { Say } from './useSay';

/** What it comes to, in words: shared with the picture and with whoever's sent it */
export function saidOf(say: Say, x: Both) {
  const { W, f, num, place, own } = say, n = apart(x.a.d, x.b.d), first = firstOf(x), [one, other] = first === 1 ? [x.b.n, x.a.n] : [x.a.n, x.b.n], kiss = actAt(place, own) === 'kiss', s = seconds(n);
  return {
    n, apart: n ? f(W.apart, { n: num(n), days: say.days(n) }) : W.equal, under: n ? f(W.unheard, { n: num(n), days: say.days(n), a: one, b: other }) : W.equalB,
    owe: !n ? '' : n > 60 ? (kiss ? W.oweMost : W.handsMost) : f(kiss ? W.owe : W.hands, { n: num(s), secs: say.secs(s) }),
  };
}
const Gap: React.FC<{ say: Say; both: Both; still?: boolean; children: (over: boolean) => React.ReactNode }> = ({ say, both, still, children }) => {
  const { W, f, num } = say, t = saidOf(say, both), calmly = still || calm(), [step, setStep] = useState(calmly ? 3 : 0), [n, setN] = useState(calmly ? t.n : 0);
  // One day, the other one, and then how far apart they are
  useEffect(() => { if (calmly) return; const a = [setTimeout(() => setStep(1), 650), setTimeout(() => { setStep(2); buzz(12); }, 1500), setTimeout(() => setStep(3), 2300)]; return () => a.forEach(clearTimeout); }, []);
  useEffect(() => {
    if (step < 3 || calmly || t.n < 2) { if (step >= 3) setN(t.n); return; } let run = 0; const from = performance.now(), long = Math.min(1500, 500 + t.n * 14);
    const go = (now: number) => { const p = Math.min(1, (now - from) / long); setN(Math.max(1, Math.round(t.n * (1 - (1 - p) ** 3)))); if (p < 1) run = requestAnimationFrame(go); else buzz(22); }; run = requestAnimationFrame(go); return () => cancelAnimationFrame(run);
  }, [step]);
  const big = t.n ? f(W.apart, { n: num(n || 1), days: say.days(n || 1) }) : W.equal, over = step >= 3;
  return (
    <div className="day-in is-gap" data-step={step}>
      <div className="day-two">{[both.a, both.b].map((x, i) => (
        <div key={i} data-open={step > i ? '' : undefined}><p className="day-who font-display">{x.n}</p><p className="day-said font-display"><span>{say.long(localDate(x.d)!)}</span></p><p className="day-what">{x.w ? W.why[x.w] : '\u00a0'}</p></div>))}</div>
      <div className="day-gap" style={{ visibility: over ? 'visible' : 'hidden' }}>
        <h1 className="day-apart font-display" style={{ ['--ems' as any]: ems(t.apart).toFixed(2) }} aria-label={t.apart} data-testid="day-apart" data-n={t.n}><span aria-hidden="true">{big}</span></h1>
        <p className="day-unheard font-display" data-testid="day-unheard"><Phrased text={t.under} whole={[both.a.n, both.b.n]} /></p>
        {t.owe && <p className="day-owe" data-testid="day-owe">{t.owe}</p>}
      </div>
      <div className="day-low" style={{ visibility: over ? 'visible' : 'hidden' }}>{children(over)}</div>
    </div>
  );
};
export default Gap;
