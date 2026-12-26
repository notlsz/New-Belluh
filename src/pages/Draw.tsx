// belluh.com/draw: ten seconds to draw somebody (docs/draw-me.md). Two ways in: draw one person, who draws you back to see it; or let everybody
// draw you. What's already out is on top. Nothing here needs an account.
import React, { useEffect, useState } from 'react';
import { useI18n, useUi } from '../i18n';
import words from '../i18n/ui/draw';
import front from '../i18n/ui/drawFront';
import SiteNav from '../components/SiteNav';
import Go from '../components/front/Go';
import Title, { Lead } from '../components/front/Title';
import Hanging from '../components/draw/Hanging';
import { sentDraws, type Sent } from '../lib/draw/keep';
import { rememberCta, trackEvent } from '../services/analytics';
import { go } from '../lib/go';
import { hasSession } from '../site/routes';

const Make = React.lazy(() => import('../components/draw/Make'));
const WallMake = React.lazy(() => import('../components/draw/Wall').then(m => ({ default: m.WallMake })));
const WallOwn = React.lazy(() => import('../components/draw/Wall').then(m => ({ default: m.WallOwn })));

const Draw: React.FC<{ onGetStarted: () => void; onLogin: () => void }> = ({ onGetStarted, onLogin }) => {
  const T = useUi(words), F = useUi(front), { f } = useI18n(), [open, setOpen] = useState<Sent | 'new' | 'me' | null>(null), [out, setOut] = useState<Sent[]>([]);
  useEffect(() => {
    setOut(sentDraws()); const look = () => { const h = window.location.hash.slice(1); if (h !== 'new' && h !== 'me') return; window.history.replaceState(window.history.state, '', window.location.pathname); setOpen(h); };
    look(); window.addEventListener('hashchange', look); return () => window.removeEventListener('hashchange', look);
  }, []);
  const close = () => { setOpen(null); setOut(sentDraws()); }, start = () => { rememberCta('draw'); if (hasSession()) window.location.assign('/'); else onGetStarted(); };
  const draw = () => { trackEvent('draw_start'); setOpen('new'); }, drawn = () => { trackEvent('draw_wall_start'); setOpen('me'); };
  return (
    <main className="min-h-[100svh] text-slate-900 font-sans [word-break:auto-phrase]" style={{ background: '#fde9a9' }}>
      <SiteNav clear onHome={() => go('/')} onLogin={onLogin} onGetStarted={onGetStarted} />
      <section className="page-x pt-24 lg:pt-24 pb-14 lg:min-h-[100svh] lg:flex lg:items-center">
        <div className="w-full grid gap-x-14 xl:gap-x-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:items-center">
          <div className="min-w-0">
            <Title first>{F.title}</Title>
            <Lead className="mt-5 md:mt-6 max-w-xl text-slate-800">{F.lead}</Lead>
            <div className="mt-7 lg:mt-9 grid grid-cols-2 sm:flex gap-2.5"><Go to="/draw#new" onGo={draw} className="deck-btn sm:px-10 bg-slate-900 text-white hover:bg-black" testid="draw-new">{F.draw}</Go><Go to="/draw#me" onGo={drawn} className="deck-btn sm:px-10 bg-white text-slate-900 hover:bg-slate-50" testid="draw-me">{F.drawn}</Go></div>
            <p className="mt-4 max-w-md text-[15.5px] leading-[1.45] text-slate-800 [text-wrap:pretty]">{T.wall.doorB}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-6">{out.slice(0, 3).map(s => <button key={s.id} type="button" onClick={() => setOpen(s)} data-testid="still-out" className="min-h-[3rem] py-1 text-left text-[16.5px] leading-snug font-semibold hover:opacity-65">{s.kind === 'two' ? <><span className="inline-block">{f(T.still, { name: s.name })}</span> <span className="inline-block underline decoration-2 underline-offset-[5px]">{T.see}</span></> : <><span className="inline-block">{T.wall.still}</span> <span className="inline-block underline decoration-2 underline-offset-[5px]">{T.wall.look}</span></>}</button>)}</div>
          </div>
          <Hanging className="mt-9 lg:mt-0" />
        </div>
      </section>
      <React.Suspense fallback={<div className="fixed inset-0 z-[120]" style={{ background: open === 'me' || (typeof open === 'object' && open?.kind === 'many') ? '#fde9a9' : '#fbd5ea' }} />}>
        {(open === 'new' || (open && typeof open === 'object' && open.kind === 'two')) && <Make key={open === 'new' ? 'new' : open.id} open={open === 'new' ? null : open} onClose={close} onStart={start} />}
        {open === 'me' && <WallMake onOpen={s => setOpen(s)} onClose={close} />}
        {open && typeof open === 'object' && open.kind === 'many' && <WallOwn sent={open} onClose={close} />}
      </React.Suspense>
    </main>
  );
};
export default Draw;
