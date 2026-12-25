// The quiz, played by whoever is reading: they're the crush, and the page asks them out (src/components/front/DayZero.tsx, src/pages/Crush.tsx).
import React, { useEffect, useMemo, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/twist';
import Burst from '../Burst';
import { firstChoice, firstEvenings, type Ask } from '../../lib/ask/quiz';
import { useTwo } from '../../lib/two';
import { trackEvent } from '../../services/analytics';
import Quiz, { GROUND } from './Quiz';

const Demo: React.FC<{ onMake: () => void; className?: string }> = ({ onMake, className = '' }) => {
  const T = useUi(words), { d, lang, country } = useI18n(), two = useTwo();
  // The page arrives with a Friday and a Saturday in it, and then it's this week's
  const [days, setDays] = useState<[string, string]>(['2027-01-08', '2027-01-09']), [end, setEnd] = useState<'yes' | 'no' | null>(null), [turn, setTurn] = useState(0);
  useEffect(() => setDays(firstEvenings(new Date())), []);
  const ask: Ask = useMemo(() => ({ by: two?.them ?? d.common.partner, to: two?.me ?? d.common.me, days, hour: 19, ...firstChoice(country, lang) }), [two, d, days, country, lang]);
  return (
    <div className={`relative overflow-hidden isolate ${className}`} data-testid="demo">
      {end ? (
        <div className="quiz" style={{ background: GROUND[1][1] }}><div className="quiz-page justify-center">
          <p className="font-display text-center text-[clamp(2.3rem,12cqw,4.2rem)] leading-[1] [text-wrap:balance]">{T.yours}</p>
          <button type="button" onClick={onMake} className="deck-btn w-full max-w-[20rem] mt-7 bg-slate-900 text-white hover:bg-black" data-testid="demo-make">{T.make}</button>
          <button type="button" onClick={() => { setEnd(null); setTurn(t => t + 1); }} aria-label={T.play} className="mt-2 w-12 h-12 text-[1.5rem] leading-none text-slate-900 hover:opacity-65">↻</button>
        </div></div>
      ) : <Quiz key={turn} ask={ask} demo onStep={s => { if (s === 5) trackEvent('twist_demo'); }} onAnswer={yes => setEnd(yes ? 'yes' : 'no')} />}
      {end === 'yes' && <Burst key={turn} within n={44} emoji={['💗', '🎉', '✨', '💖']} />}
    </div>
  );
};
export default Demo;
