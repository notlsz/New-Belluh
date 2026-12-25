// The landing page's middle and end: three cards from the ordinary days, what all of it is for, the story a couple already has,
// and the last photo, thirty years on. Everything in them is an example.
import React from 'react';
import { ArrowRight } from 'lucide-react';
import { LineFace, MemoryFace, QuestionFace } from '../deck/faces';
import { useI18n, useUi } from '../../i18n';
import hero from '../../i18n/ui/hero';
import dates from '../../i18n/ui/datesLanding';
import metOnApp from '../../i18n/ui/metOnApp';
import deckUi from '../../i18n/ui/deck';
import { TONES } from '../../lib/deck';
import { widest } from '../../lib/ems';
import PageLink from '../PageLink';
import Title, { Lead } from './Title';
import science from '../../i18n/ui/science';
import names from '../../i18n/ui/two';
import { letterFace, useTwo } from '../../lib/two';
import { useDayOne } from '../../lib/dayOne';
import { localDate } from '../../lib/deck';

export const Between: React.FC = () => {
  const T = useUi(hero), L = useUi(dates), K = useUi(deckUi), W = useUi(names), two = useTwo();
  const { d, f, num } = useI18n();
  // The one who isn't reading: her, or whoever they named second
  const her = two ? { name: two.them, avatar: letterFace(two.them, 1) } : { name: d.common.me, avatar: '/milestones/her.webp' };
  const cards = [
    <LineFace key="line" who={her} when="" text={two ? W.line : T.line} foot={f(K.loveKnows, { name: her.name })} />,
    <QuestionFace key="question" question={L.evenings[0].ask} label={T.question} them={her} answered={her.name} note={K.bothAnswer} />,
    <MemoryFace key="memory" day={f(K.day, { n: num(47) })} date="" text={T.memory} photo="/moments/paris-seine.webp" by="" lazy />,
  ];
  return (
    <section id="between" className="py-24 md:py-36 scroll-mt-16" style={{ background: TONES.butter.bg }}>
      <div className="page-x"><Title>{[d.stories.title1, d.stories.title2]}</Title><p className="mt-6 max-w-2xl text-[18px] md:text-[1.3rem] leading-[1.5] text-slate-800 [text-wrap:pretty]">{d.stories.sub}</p></div>
      <ul className="page-x mt-12 md:mt-16 flex gap-4 md:gap-6 overflow-x-auto snap-x snap-mandatory no-scrollbar lg:grid lg:grid-cols-3">
        {cards.map(x => <li key={x.key} className="deck-card relative shrink-0 snap-center w-[min(84vw,22rem)] lg:w-auto h-[29rem] rounded-[2.4rem] overflow-hidden bg-white">{x}</li>)}
      </ul>
    </section>
  );
};

/** What it's for, as large as a screen allows, and nothing else on it */
export const OffYourPhone: React.FC = () => {
  const S = useUi(science);
  return (
    <section id="off-your-phone" className="page-x py-24 md:py-36 scroll-mt-0" style={{ background: '#f0addd' }}>
      <Title className="say-big">{S.missionLine}</Title>
      <Lead className="mt-8 md:mt-10 max-w-2xl text-slate-900">{S.missionSub}</Lead>
    </section>
  );
};

/** The app they met on and the photos on their phones: where the story already is */
export const BringIt: React.FC<{ onStart: () => void }> = ({ onStart }) => {
  const T = useUi(hero), M = useUi(metOnApp), K = useUi(deckUi);
  const { f, num } = useI18n();
  const shot = (src: string, cls: string) => <img src={`/milestones/s/${src}.webp`} alt="" loading="lazy" decoding="async" draggable={false} className={`absolute rounded-[1.6rem] object-cover shadow-[0_30px_50px_-30px_rgba(20,10,40,.55)] ${cls}`} />;
  return (
    <section id="bring" className="page-x py-24 md:py-36 scroll-mt-16">
      <div className="grid lg:grid-cols-2 gap-14 lg:gap-20 items-center">
        <div>
          <Title>{T.bring}</Title>
          <p className="mt-6 text-[18px] md:text-[1.3rem] leading-[1.5] text-slate-600 [text-wrap:pretty]">{M.sub}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2"><button type="button" onClick={onStart} className="deck-btn !px-8 bg-slate-900 text-white hover:bg-black">{M.cta}</button><PageLink to="/inside" className="h-12 inline-flex items-center gap-2 text-[16.5px] font-semibold text-slate-900 hover:opacity-65">{T.inside} <ArrowRight size={17} /></PageLink></div>
        </div>
        <div className="relative h-[27rem] md:h-[33rem] rounded-[2.6rem] overflow-hidden" style={{ background: TONES.sky.bg }} aria-hidden="true">
          {shot('first-date', 'w-[46%] aspect-[4/5] right-[6%] top-[7%] rotate-[5deg]')}
          {shot('first-kiss', 'w-[36%] aspect-[4/5] right-[34%] bottom-[7%] -rotate-[6deg]')}
          {shot('just-married', 'w-[30%] aspect-[4/5] right-[5%] bottom-[12%] rotate-[7deg]')}
          <div className="absolute left-[6%] top-[12%] w-[min(17rem,62%)] flex flex-col gap-2 text-[15.5px] leading-snug">
            <p className="font-display text-[2.6rem] md:text-[3.2rem] leading-none text-slate-900 mb-2">{f(K.day, { n: num(1) })}</p>
            <p className="self-start max-w-full rounded-[1.3rem] rounded-bl-md bg-white px-4 py-2.5 text-slate-900 [text-wrap:balance]">{T.chat[0]}</p>
            <p className="self-end max-w-full rounded-[1.3rem] rounded-br-md bg-slate-900 px-4 py-2.5 text-white [text-wrap:balance]">{T.chat[1]}</p>
          </div>
        </div>
      </div>
    </section>
  );
};

/** Thirty years on, the same laugh: the page ends on the card it began with */
export const LastWord: React.FC<{ onStart: () => void; onLogin: () => void }> = ({ onStart, onLogin }) => {
  const T = useUi(hero), L = useUi(dates), K = useUi(deckUi), W = useUi(names);
  const { d, f, num, date } = useI18n();
  const day = f(K.day, { n: num(10957) }), one = localDate(useDayOne());
  // Counted from their own day 1, once they've said which it is
  const then = one && new Date(one.getFullYear(), one.getMonth(), one.getDate() + 10956);
  return (
    <section className="page-x py-20 md:py-28 overflow-hidden" style={{ background: TONES.lilac.bg }}>
      <div className="grid gap-10 lg:gap-16 lg:grid-cols-[minmax(0,1fr)_27.5rem] lg:items-center">
        <div>
          <h2 id="day-last" className="last-day font-display text-slate-900" style={{ ['--ems' as any]: widest([day]) }}>{day}</h2>
          <p className="mt-4 md:mt-6 font-display text-[2.1rem] md:text-[3.2rem] leading-[1.05] text-slate-900 [text-wrap:balance]">{T.days[4]}</p>
          {then && <p className="mt-4 text-[18px] md:text-[1.3rem] font-medium leading-snug text-slate-800">{f(W.on, { date: date(then, { day: 'numeric', month: 'long', year: 'numeric' }) })}</p>}
          <div className="hidden lg:flex items-center gap-7 mt-10"><button type="button" onClick={onStart} className="deck-btn !px-9 bg-slate-900 text-white hover:bg-black">{L.cta}</button><button type="button" onClick={onLogin} className="h-12 text-[17px] font-semibold text-slate-900 hover:opacity-65">{d.common.haveAccount}</button></div>
        </div>
        <div className="deck-card relative w-full max-w-[27.5rem] mx-auto aspect-[928/1152] rounded-[2.6rem] overflow-hidden rotate-[-2deg] bg-[#1a1210]">
          <picture><source type="image/avif" srcSet="/milestones/30th-anniversary.avif" /><img src="/milestones/30th-anniversary.webp" alt="" loading="lazy" decoding="async" draggable={false} className="absolute inset-0 w-full h-full object-cover" /></picture>
        </div>
        <div className="lg:hidden"><button type="button" onClick={onStart} className="deck-btn w-full bg-slate-900 text-white hover:bg-black">{L.cta}</button><button type="button" onClick={onLogin} className="mt-1 w-full h-12 text-[16px] font-semibold text-slate-900 hover:opacity-65">{d.common.haveAccount}</button></div>
      </div>
    </section>
  );
};
