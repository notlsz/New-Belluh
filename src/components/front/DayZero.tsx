// Day 0: before there's a day 1, somebody has to ask. The reader plays the quiz a crush gets, and the page asks them out (docs/plot-twist.md).
import React from 'react';
import Title, { Lead } from './Title';
import Demo from '../ask/Demo';
import { useUi } from '../../i18n';
import words from '../../i18n/ui/twist';
import PageLink from '../PageLink';
import { trackEvent } from '../../services/analytics';
import { go } from '../../lib/go';

const DayZero: React.FC = () => {
  const T = useUi(words), make = () => { trackEvent('ask_cta', { from: 'front' }); go('/crush'); };
  return (
    <section id="crush" data-testid="day-zero" className="page-x py-20 md:py-28 scroll-mt-0 overflow-hidden" style={{ background: '#ffd9c7' }}>
      <div className="grid gap-x-16 xl:gap-x-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:items-center">
        <div className="min-w-0">
          <Title>{T.title}</Title>
          <Lead className="mt-5 md:mt-6 max-w-xl text-slate-800">{T.lead}</Lead>
          <PageLink to="/crush" onGo={() => trackEvent('ask_cta', { from: 'front' })} className="deck-btn w-full sm:w-auto sm:px-9 mt-8 bg-slate-900 text-white hover:bg-black max-lg:hidden" data-testid="make-ask">{T.make}</PageLink>
        </div>
        <div className="mt-9 lg:mt-0 mx-auto w-full max-w-[25rem]">
          <Demo onMake={make} className="w-full aspect-[9/15.4] rounded-[2.6rem]" />
        </div>
        <PageLink to="/crush" onGo={() => trackEvent('ask_cta', { from: 'front' })} className="deck-btn w-full mt-6 bg-slate-900 text-white hover:bg-black lg:hidden">{T.make}</PageLink>
      </div>
    </section>
  );
};
export default DayZero;
