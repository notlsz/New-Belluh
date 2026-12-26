// belluh.com/word: the word nobody can say today (docs/dont-say-it.md). A black screen, a finger, and whoever has seen what's behind it is playing. Then
// it's for them alone, for somebody they pick, or for a whole table. Nothing here needs an account.
import React, { useEffect, useState } from 'react';
import { useI18n, useUi } from '../i18n';
import words from '../i18n/ui/word';
import front from '../i18n/ui/wordFront';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import OwnFoot from '../components/OwnFoot';
import Title, { Lead } from '../components/front/Title';
import Eve from '../components/front/Eve';
import Alone, { GROUND, type Want } from '../components/word/Alone';
import { rememberCta, trackEvent } from '../services/analytics';
import { go } from '../lib/go';
import { hasSession } from '../site/routes';

const Word: React.FC<{ onGetStarted: () => void; onLogin: () => void }> = ({ onGetStarted, onLogin }) => {
  const T = useUi(words), F = useUi(front), { own } = useI18n(), [want, setWant] = useState<Want>(null), [game, setGame] = useState(false), [bg, setBg] = useState(GROUND);
  useEffect(() => { const h = () => { const part = window.location.hash.slice(1); if (part !== 'new' && part !== 'eve') return; window.history.replaceState(window.history.state, '', window.location.pathname); setWant(part === 'eve' ? 'eve' : 'lay'); }; h(); window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h); }, []);
  const start = () => { rememberCta('word'); if (hasSession()) window.location.assign('/'); else onGetStarted(); };
  return (
    <main className="font-sans text-slate-900 [word-break:auto-phrase]" style={{ background: bg }} data-testid="word-page">
      <Alone nav={own ? <a href="/" className="word-mark" aria-label="Belluh"><span className="font-display">Belluh</span></a> : <SiteNav clear onHome={() => go('/')} onLogin={onLogin} onGetStarted={onGetStarted} />} want={want} onWant={setWant} onGame={setGame} onGround={setBg} onStart={start} />
      {!game && <>
        <Eve onSet={() => { trackEvent('word_eve'); setWant('eve'); }} onPlay={() => setWant('lay')} />
        <section className="page-x py-20 md:py-28 bg-white"><div className="grid gap-10 lg:grid-cols-2 lg:gap-20"><div><Title>{F.title}</Title><Lead className="mt-5 max-w-xl text-slate-700">{F.lead}</Lead><button type="button" onClick={start} className="deck-btn mt-8 px-10 bg-slate-900 text-white hover:bg-black">{T.keepGo}</button></div>
          <div><h2 className="font-display text-[1.9rem] leading-none">{T.rulesT}</h2><ul className="word-rules mt-5">{T.rules.map(r => <li key={r}>{r}</li>)}</ul></div></div></section>
        {own ? <OwnFoot own={own} page="/word" /> : <div className="far"><SiteFooter onTop={() => go('/')} onSection={id => go(['pricing', 'faq'].includes(id) ? `/#${id}` : `/inside#${id}`)} onGetStarted={onGetStarted} onLogin={onLogin} /></div>}
      </>}
    </main>
  );
};
export default Word;
