// belluh.com/half: what Other Half is, in one picture, and the camera behind one button. With a sealed half after the # it
// opens on that instead (docs/other-half.md). Nothing here needs an account until someone wants to keep the picture.
import React, { useEffect, useState } from 'react';
import { useUi } from '../i18n';
import words from '../i18n/ui/half';
import deckUi from '../i18n/ui/deck';
import SiteNav from '../components/SiteNav';
import Halves from '../components/half/Halves';
import { PAIRS } from '../lib/half/poster';
import { halfHash, halfIn } from '../lib/half/half';
import { waiting } from '../lib/half/keep';
import { rememberCta, trackEvent } from '../services/analytics';
import { go } from '../lib/go';
import { wantsHalf } from '../lib/half/open';
import { hasSession } from '../site/routes';
import { ems } from '../lib/ems';

const Maker = React.lazy(() => import('../components/half/HalfMaker'));

const Half: React.FC<{ onGetStarted: () => void; onLogin: () => void }> = ({ onGetStarted, onLogin }) => {
  const T = useUi(words), K = useUi(deckUi);
  const [link, setLink] = useState<{ id: string; key: string } | null>(null), [open, setOpen] = useState(false);
  /** One of theirs that's still out, on this device */
  const [mine, setMine] = useState<{ id: string; key: string } | null>(null);
  useEffect(() => { if (!open) setMine(waiting()[0] ?? null); }, [open]);
  useEffect(() => {
    const look = () => { const l = halfIn(window.location.hash); setLink(l); if (l) setOpen(true); };
    look(); if (wantsHalf()) setOpen(true);
    window.addEventListener('hashchange', look); return () => window.removeEventListener('hashchange', look);
  }, []);
  const take = () => { trackEvent('half_start'); setOpen(true); };
  const close = () => { setOpen(false); setLink(null); if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname); };
  const story = () => { rememberCta('half'); if (hasSession()) window.location.assign('/'); else onGetStarted(); };
  return (
    <main className="min-h-[100svh] bg-white text-slate-900 font-sans">
      <SiteNav clear onHome={() => go('/')} onLogin={onLogin} onGetStarted={onGetStarted} />
      <section className="hero-halves half-page" style={{ ['--word' as any]: 3 }}>
        <Halves now hint pair={PAIRS[0]} sizes="(min-width: 1024px) min(62vw, 110vh), 125vw" className="hero-stage" />
        <div className="half-say px-5 pt-5 pb-6 max-w-[33rem] mx-auto text-center lg:max-w-none">
          <h1 className="font-display text-[clamp(2.3rem,10.4vw,3.6rem)] lg:text-[min(clamp(3.4rem,5.4vw,5.6rem),calc((44vw_-_8.5rem)/var(--line)))] leading-[1] tracking-[-.03em] [word-break:auto-phrase]" style={{ ['--line' as any]: Math.max(...K.halfTitle.map(ems)).toFixed(2) }}><span className="lg:block">{K.halfTitle[0]}</span> <span className="inline-block lg:block">{K.halfTitle[1]}</span></h1>
          <p className="mt-3 lg:mt-6 text-[17px] lg:text-[1.3rem] leading-[1.42] text-slate-800 [text-wrap:balance]">{K.halfBody}</p>
          <button type="button" onClick={take} className="deck-btn w-full lg:max-w-[23rem] mt-5 lg:mt-8 bg-slate-900 text-white hover:bg-black" data-testid="take-half">{K.halfYes}</button>
          {mine && <button type="button" onClick={() => { window.location.hash = halfHash(mine.id, mine.key); }} className="mt-1.5 h-11 px-4 text-[16px] font-semibold text-slate-900 hover:opacity-65">{T.out}</button>}
          <p className="mt-3 lg:mt-5 text-[13.5px] lg:text-[15px] leading-snug text-slate-600 [text-wrap:balance]">{T.safe}</p>
        </div>
      </section>
      {open && <React.Suspense fallback={<div className="fixed inset-0 z-[120]" style={{ background: `linear-gradient(90deg, ${PAIRS[0][0]} 50%, ${PAIRS[0][1]} 50%)` }} />}><Maker key={link?.id ?? 'new'} page link={link} onClose={close} onStory={story} /></React.Suspense>}
    </main>
  );
};
export default Half;
