// Right under the first screen: two portraits by people who can't draw, drawn again while they're looked at, and the ten seconds they take
// (docs/draw-me.md). "Draw them" is the paper itself, "Get drawn" a wall for the group chat; neither asks who you are.
import React from 'react';
import { useUi } from '../../i18n';
import words from '../../i18n/ui/drawFront';
import Go from './Go';
import Title, { Lead } from './Title';
import Hanging from '../draw/Hanging';
import { trackEvent } from '../../services/analytics';
import { go } from '../../lib/go';

const DrawEach: React.FC = () => {
  const T = useUi(words), to = (part: 'new' | 'me') => () => { trackEvent('draw_cta', { from: 'front', part }); go(`/draw#${part}`); };
  const act = <div className="grid grid-cols-2 sm:flex gap-2.5"><Go to="/draw#new" onGo={to('new')} className="deck-btn sm:px-10 bg-slate-900 text-white hover:bg-black" testid="front-draw">{T.draw}</Go><Go to="/draw#me" onGo={to('me')} className="deck-btn sm:px-10 bg-white text-slate-900 hover:bg-slate-50" testid="front-drawn">{T.drawn}</Go></div>;
  return (
    <section id="draw" data-testid="draw-each" className="page-x py-20 md:py-28 scroll-mt-0 overflow-hidden" style={{ background: '#fde9a9' }}>
      <div className="grid gap-x-14 xl:gap-x-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:items-center">
        <div className="min-w-0"><Title>{T.title}</Title><Lead className="mt-5 md:mt-6 max-w-xl text-slate-800">{T.lead}</Lead><div className="mt-8 lg:mt-10 max-lg:hidden">{act}</div></div>
        <Hanging className="mt-9 lg:mt-0" />
        <div className="mt-8 lg:hidden">{act}</div>
      </div>
    </section>
  );
};
export default DrawEach;
