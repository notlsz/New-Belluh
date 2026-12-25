// belluh.com/crush: ask your crush out without asking (docs/plot-twist.md). The quiz to play on one side, "Make yours" on the other, and what's
// already out on top. Nothing here needs an account until there are two of them.
import React, { useEffect, useState } from 'react';
import { useI18n, useUi } from '../i18n';
import words from '../i18n/ui/ask';
import twist from '../i18n/ui/twist';
import SiteNav from '../components/SiteNav';
import Title, { Lead } from '../components/front/Title';
import Demo from '../components/ask/Demo';
import { asks } from '../lib/ask/api';
import { keepAsk, madeHere, sentAsks, type Sent } from '../lib/ask/keep';
import { askFrom, askIn, unseal } from '../lib/ask/quiz';
import { rememberCta, trackEvent } from '../services/analytics';
import { go } from '../lib/go';
import { hasSession } from '../site/routes';

const Maker = React.lazy(() => import('../components/ask/Maker'));

const Crush: React.FC<{ onGetStarted: () => void; onLogin: () => void }> = ({ onGetStarted, onLogin }) => {
  const T = useUi(words), Q = useUi(twist), { f } = useI18n(), [open, setOpen] = useState<Sent | 'new' | null>(null), [out, setOut] = useState<Sent[]>([]);
  useEffect(() => {
    setOut(sentAsks());
    const look = async () => {
      if (window.location.hash === '#new') { window.history.replaceState(window.history.state, '', window.location.pathname); setOpen('new'); return; }
      // From their own calendar: it opens on any phone
      const l = askIn(window.location.hash); if (!l) return; window.history.replaceState(window.history.state, '', window.location.pathname);
      const here = madeHere(l.id); if (here) { setOpen(here); return; } if (!l.owner) return;
      const r = await asks.look(l.id, l.owner, true), ask = askFrom(await unseal(r.data?.sealed, l.key, 'ask')); if (!ask) return;
      const s = { id: l.id, key: l.key, owner: l.owner, ask }; keepAsk(s); setOut(sentAsks()); setOpen({ ...s, at: Date.now() });
    };
    void look(); window.addEventListener('hashchange', look); return () => window.removeEventListener('hashchange', look);
  }, []);
  const make = () => { trackEvent('ask_start'); void import('../components/ask/Maker'); setOpen('new'); }, start = () => { rememberCta('ask'); if (hasSession()) window.location.assign('/'); else onGetStarted(); };
  const cta = <button type="button" onClick={make} className="deck-btn w-full sm:w-auto sm:px-10 bg-slate-900 text-white hover:bg-black" data-testid="make-ask">{Q.make}</button>;
  return (
    <main className="min-h-[100svh] text-slate-900 font-sans" style={{ background: '#ffd9c7' }}>
      <SiteNav clear onHome={() => go('/')} onLogin={onLogin} onGetStarted={onGetStarted} />
      <section className="page-x pt-24 lg:pt-28 pb-14 lg:min-h-[100svh] lg:flex lg:items-center">
        <div className="w-full grid gap-x-16 xl:gap-x-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-center">
          <div className="min-w-0">
            <Title first>{Q.title}</Title>
            <Lead className="mt-5 md:mt-6 max-w-xl text-slate-800">{Q.lead}</Lead>
            <div className="mt-7 lg:mt-9">{cta}</div>
            <div className="min-h-[3rem] mt-2 flex flex-wrap items-center gap-x-6">{out.slice(0, 3).map(s => <button key={s.id} type="button" onClick={() => setOpen(s)} data-testid="still-out" className="min-h-[3rem] py-1 text-left text-[16.5px] leading-snug font-semibold underline decoration-2 underline-offset-[5px] hover:opacity-65">{f(T.still, { name: s.ask.to })} {T.see}</button>)}</div>
            <p className="max-w-md text-[14.5px] leading-[1.5] text-slate-700 [text-wrap:pretty]">{T.safe}</p>
          </div>
          <Demo onMake={make} className="mt-9 lg:mt-0 mx-auto w-full max-w-[24rem] aspect-[9/15.4] lg:max-h-[82svh] rounded-[2.6rem]" />
        </div>
      </section>
      {open && <React.Suspense fallback={<div className="fixed inset-0 z-[120]" style={{ background: '#cfe9f3' }} />}><Maker key={open === 'new' ? 'new' : open.id} open={open === 'new' ? null : open} onClose={() => { setOpen(null); setOut(sentAsks()); }} onStart={start} /></React.Suspense>}
    </main>
  );
};
export default Crush;
