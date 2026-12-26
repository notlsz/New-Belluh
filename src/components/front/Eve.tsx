// The night the game was made for (docs/dont-say-it.md): on December 31 the word is "year", on Valentine's Day it's "love". Both are in the page; which one
// shows, and whether any does, the calendar decides before anything is drawn (src/boot/head.ts, data-eve).
import React from 'react';
import { useUi } from '../../i18n';
import words from '../../i18n/ui/wordFront';
import Go from './Go';
import Title, { Lead } from './Title';
import { Big } from '../../lib/emoji3d';

const Eve: React.FC<{ onSet: () => void; onPlay: () => void }> = ({ onSet, onPlay }) => {
  const T = useUi(words), one = (when: 'ny' | 'love', title: string, body: string, say: string, to: string, run: () => void, pics: string[], bg: string) => (
    <section className={`eve on-${when} page-x`} data-testid={`eve-${when}`} style={{ background: bg }}>
      <div className="eve-in"><div className="min-w-0"><Title>{title}</Title><Lead className="mt-5 md:mt-6 max-w-xl text-slate-800">{body}</Lead><div className="mt-8 md:mt-10"><Go to={to} onGo={run} className="deck-btn w-full sm:w-auto sm:px-12 bg-slate-900 text-white hover:bg-black" testid={`eve-go-${when}`}>{say}</Go></div></div>
        <div className="eve-pics" aria-hidden="true">{pics.map((e, i) => <Big key={i} e={e} now={false} />)}</div></div>
    </section>
  );
  return <>{one('ny', T.eve, T.eveB, T.eveGo, '/word#eve', onSet, ['🥂', '🤐', '🎤'], '#bda6fb')}{one('love', T.love, T.loveB, T.loveGo, '/word#new', onPlay, ['🤐', '💋'], '#ffa9c8')}</>;
};
export default Eve;
