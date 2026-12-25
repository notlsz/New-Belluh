// Who's the better half? The part of Other Half everyone else plays (docs/other-half.md): friends tap one, the line moves,
// and the other one owes a date. Worked here on the two from the top of the page, by the halves that weren't on it.
import React, { useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import hero from '../../i18n/ui/hero';
import dates from '../../i18n/ui/datesLanding';
import deckUi from '../../i18n/ui/deck';
import Halves from '../half/Halves';
import Lines from '../Lines';
import Ticket from '../deck/Ticket';
import Title from './Title';
import { PAIRS } from '../../lib/half/poster';
import { Big } from '../../lib/emoji3d';
import { TONES } from '../../lib/deck';
import { buzz } from '../../lib/buzz';
import { trackEvent } from '../../services/analytics';

const BetterHalf: React.FC<{ onTake: () => void }> = ({ onTake }) => {
  const T = useUi(hero), L = useUi(dates), K = useUi(deckUi), { d, f, date } = useI18n(), names = [d.common.partner, d.common.me];
  const [picked, setPicked] = useState<0 | 1 | null>(null);
  const pick = (i: 0 | 1) => () => { setPicked(i); buzz(14); trackEvent('hero_vote'); };
  const saturday = date(new Date(Date.UTC(2026, 0, 10)), { weekday: 'long', timeZone: 'UTC' }), day = saturday.charAt(0).toUpperCase() + saturday.slice(1);
  const name = (i: 0 | 1, cls = '') => <button key={i} type="button" onClick={pick(i)} disabled={picked !== null} aria-pressed={picked === i} className={`deck-btn w-full bg-white text-slate-900 hover:bg-slate-50 disabled:opacity-100 ${cls}`} data-testid={`better-${i}`}>{names[i]}</button>;
  const owed = <><div className="ticket-print"><Ticket when={day} title={L.evenings[1].title} n={1} icon="🥟" ink={TONES.rose.ink} line={TONES.rose.soft} /></div><button type="button" onClick={onTake} className="deck-btn w-full mt-3 bg-slate-900 text-white hover:bg-black">{K.halfYes}</button></>;
  return (
    <section id="better" className={`better-half scroll-mt-0 ${picked === null ? '' : 'better-said'}`} data-testid="better">
      <Halves pair={PAIRS[1]} people={['him', 'her']} seam={picked === null ? 50 : picked ? 38 : 62} sizes="(min-width: 1024px) min(52vw, 80vh), 110vw" className="better-stage">
        <div className="better-head text-center">
          <Title className="max-w-4xl mx-auto">{K.better}</Title>
          <p className="mt-3 md:mt-5 text-[18px] md:text-[1.3rem] font-medium leading-[1.42] text-slate-900 [text-wrap:balance]" aria-live="polite">{picked === null ? <Lines text={T.betterSub} /> : <>{f(K.youSay, { name: names[picked] })} {f(K.owes, { name: names[picked ? 0 : 1] })}</>}</p>
        </div>
        {picked !== null && <span key={picked} aria-hidden className={`better-crown ${picked ? 'better-crown-r' : 'better-crown-l'}`}><Big e="👑" className="w-full h-full its-on" /></span>}
        {([0, 1] as const).map(i => (
          <div key={i} className={`better-side ${i ? 'better-side-r' : 'better-side-l'}`}>
            <p className="better-tell font-display text-slate-900 [text-wrap:balance] [word-break:auto-phrase]">{T.tells[i]}</p>
            {/* On a laptop the date is on the side of whoever owes it */}
            <div className="hidden lg:block mt-6">{picked !== null && picked !== i ? <div className="max-w-[23rem] text-left">{owed}</div> : name(i, 'max-w-[13rem]')}</div>
          </div>
        ))}
        <div className="better-act lg:hidden">{picked === null ? <div className="grid grid-cols-2 gap-2.5">{name(0)}{name(1)}</div> : owed}</div>
      </Halves>
    </section>
  );
};
export default BetterHalf;
