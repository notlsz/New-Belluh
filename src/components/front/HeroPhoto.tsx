// The first screen: one photo of a night out, set large, one line on it, and one sentence that says what Belluh is. The two of
// them keep their faces: they sit above the words on a phone and beside them on a laptop, and the dark of the bar carries on
// behind what's written (.first in src/styles.css).
import React from 'react';
import { useI18n, useUi } from '../../i18n';
import hero from '../../i18n/ui/hero';
import deckUi from '../../i18n/ui/deck';
import FirstPhoto from '../FirstPhoto';
import Lines, { sentences } from '../Lines';
import { leadingApp } from '../MetOnApp';
import { Emoji } from '../../lib/emoji3d';
import { widest } from '../../lib/ems';

/** How wide the whole photo is drawn, crop included (scripts/prerender.mjs asks for it ahead with the same words) */
export const FIRST_SIZES = '(min-width: 1024px) and (min-aspect-ratio: 5/4) max(64vw, 81vh), max(100vw, 54vh)';

const HeroPhoto: React.FC<{ onTake: () => void; onStart: () => void }> = ({ onTake, onStart }) => {
  const T = useUi(hero), K = useUi(deckUi), { d, f, country, lang } = useI18n(), app = leadingApp(country, lang), lines = sentences(app ? f(T.brand, { app }) : T.generic);
  const chips = [['💗', d.hero.chipFree], ['🔒', d.hero.chipPrivate], ['💬', d.hero.chipText]];
  return (
    <section data-testid="hero" className="first" style={{ ['--ems' as any]: widest(lines) }}>
      <div className="first-photo"><div className="first-in relative h-full"><FirstPhoto sizes={FIRST_SIZES} className="first-crop" /></div></div>
      <div className="first-say">
        <h1 className="first-line font-display">{lines.map((x, i) => <span key={i} className="block">{x}{' '}</span>)}</h1>
        <p className="first-what [text-wrap:pretty]"><Lines text={T.what} /></p>
        <div className="first-do">
          <button type="button" onClick={onTake} className="deck-btn sm:px-9 bg-white text-slate-900 hover:bg-white/90" data-testid="take-half">{K.halfYes}</button>
          <button type="button" onClick={onStart} className="deck-btn sm:px-5 text-white hover:opacity-70">{d.common.startFree}</button>
        </div>
        <ul className="first-chips">{chips.map(([e, x]) => <li key={e} className="inline-flex items-center gap-2"><Emoji e={e} size={17} now />{x}</li>)}</ul>
      </div>
    </section>
  );
};
export default HeroPhoto;
