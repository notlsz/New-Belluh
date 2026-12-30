// The first screen: one photo of a night out, set large, one line on it, and one sentence that says what Belluh is. The two of
// them keep their faces: they sit above the words on a phone and beside them on a laptop, and the dark of the bar carries on
// behind what's written (.first in src/styles.css). Once the page is up, the rain on the window behind them moves (rain.ts).
import React, { useEffect, useRef } from 'react';
import { useI18n, useUi } from '../../i18n';
import hero from '../../i18n/ui/hero';
import kissFront from '../../i18n/ui/kissFront';
import dayFront from '../../i18n/ui/dayFront';
import { LAST } from '../../lib/day/count';
import FirstPhoto from '../FirstPhoto';
import Go from './Go';
import { sentences } from '../Lines';
import { leadingApp } from '../MetOnApp';
import { Emoji } from '../../lib/emoji3d';
import { widest } from '../../lib/ems';
import { calm } from '../../lib/useSeen';

/** How wide the whole photo is drawn, crop included (scripts/prerender.mjs asks for it ahead with the same words) */
export const FIRST_SIZES = '(min-width: 1024px) and (min-aspect-ratio: 5/4) max(64vw, 81vh), max(100vw, 54vh)';

const HeroPhoto: React.FC<{ onDay: () => void; onStart: () => void; /** All of it, with two people we made up (docs/try.md) */ onTry: () => void }> = ({ onDay, onStart, onTry }) => {
  const T = useUi(hero), { d, f, num, country, lang } = useI18n(), X = useUi(kissFront), W = useUi(dayFront), app = leadingApp(country, lang), lines = sentences(app ? f(T.brand, { app }) : T.generic);
  const glass = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (calm() || (navigator as any).connection?.saveData) return;
    let stop = () => {}, gone = false, id = 0;
    const start = () => { import('./rain').then(m => { if (!gone && glass.current) stop = m.rain(glass.current); }).catch(() => { /* the photo stays as it is */ }); };
    const soon = () => { id = window.setTimeout(() => ('requestIdleCallback' in window ? window.requestIdleCallback(start, { timeout: 2000 }) : start()), 500); };
    if (document.readyState === 'complete') soon(); else window.addEventListener('load', soon, { once: true });
    return () => { gone = true; stop(); window.clearTimeout(id); window.removeEventListener('load', soon); };
  }, []);
  const chips = [['💗', d.hero.chipFree], ['🔒', d.hero.chipPrivate], ['💬', d.hero.chipText]];
  return (
    <section data-testid="hero" className="first" style={{ ['--ems' as any]: widest(lines) }}>
      <div className="first-photo"><div className="first-in relative h-full"><FirstPhoto sizes={FIRST_SIZES} className="first-crop" /><canvas ref={glass} width={928} height={1152} aria-hidden="true" className="first-crop absolute inset-0 w-full h-full object-cover" /></div></div>
      <div className="first-say">
        <h1 className="first-line font-display">{lines.map((x, i) => <span key={i} className="block">{x}{' '}</span>)}</h1>
        <p className="first-what [text-wrap:balance]">{f(W.what, { a: num(1), b: num(LAST) })}</p>
        <div className="first-do">
          <Go to="/day" onGo={onDay} className="deck-btn sm:px-7 bg-white text-slate-900 hover:bg-white/90" testid="hero-day">{W.ask}</Go>
          <Go to="/signup" onGo={onStart} className="deck-btn sm:px-5 text-white hover:opacity-70">{d.common.startFree}</Go>
        </div>
        <Go to="/try" onGo={onTry} className="first-try" testid="hero-try">{X.all}</Go>
        <ul className="first-chips">{chips.map(([e, x]) => <li key={e} className="inline-flex items-center gap-2"><Emoji e={e} size={17} now />{x}</li>)}</ul>
      </div>
    </section>
  );
};
export default HeroPhoto;
