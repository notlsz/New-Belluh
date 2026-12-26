// The nights the game was made for (docs/dont-say-it.md): on December 31 the word is in the greeting itself, on Valentine's Day it's "love". Both are in the page; which one
// shows, and whether any does, the calendar decides before anything is drawn (src/boot/head.ts, data-eve).
import React, { useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import front from '../../i18n/ui/wordFront';
import Go from './Go';
import { Belt, HelloBig, useEve } from './Hello';
import Title, { Lead } from './Title';
import { webOrigin } from '../../lib/address';
import { Big } from '../../lib/emoji3d';

const NewYear: React.FC<{ onSet: () => void; onPlay: () => void }> = ({ onSet, onPlay }) => {
  const F = useUi(front), { at } = useI18n(), { g, eve, now, free } = useEve(), [busy, setBusy] = useState(false), [done, setDone] = useState(false);
  const post = async () => { if (busy) return; setBusy(true); setDone(false); const { postHello } = await import('../../lib/word/hello'), how = await postHello(g, free, F.eveU, `${webOrigin()}${at('/word')}`); setBusy(false); setDone(how === 'saved'); };
  return (
    <section className="eve on-ny" data-testid="eve-ny" data-free={free} style={{ background: '#bda6fb' }}>
      <div className="page-x hello-in">
        <HelloBig g={g} free={free} />
        <div className="hello-say"><p className="font-display hello-why">{F.eve}</p><Lead className="mt-3 md:mt-4 max-w-xl text-slate-800">{F.eveB}</Lead></div>
        <div className="hello-do"><button type="button" onClick={() => void post()} disabled={busy} aria-busy={busy} className="deck-btn w-full sm:w-auto sm:px-14 bg-slate-900 text-white hover:bg-black" data-testid="eve-post">{done ? F.eveDone : F.evePost}</button>
          <Go to={free ? '/word#new' : '/word#eve'} onGo={free ? onPlay : onSet} className="deck-btn w-full sm:w-auto sm:px-12 bg-white text-slate-900 hover:bg-slate-50" testid="eve-go-ny">{F.eveGo}</Go></div>
      </div>
      <Belt eve={eve} now={now} />
    </section>
  );
};
const Eve: React.FC<{ onSet: () => void; onPlay: () => void }> = ({ onSet, onPlay }) => {
  const F = useUi(front);
  return (
    <>
      <NewYear onSet={onSet} onPlay={onPlay} />
      <section className="eve on-love page-x" data-testid="eve-love" style={{ background: '#ffa9c8' }}>
        <div className="eve-in"><div className="min-w-0"><Title>{F.love}</Title><Lead className="mt-5 md:mt-6 max-w-xl text-slate-800">{F.loveB}</Lead><div className="mt-8 md:mt-10"><Go to="/word#new" onGo={onPlay} className="deck-btn w-full sm:w-auto sm:px-12 bg-slate-900 text-white hover:bg-black" testid="eve-go-love">{F.loveGo}</Go></div></div>
          <div className="eve-pics" aria-hidden="true">{['🤐', '💋'].map((e, i) => <Big key={i} e={e} now={false} />)}</div></div>
      </section>
    </>
  );
};
export default Eve;
