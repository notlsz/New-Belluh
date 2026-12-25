// Right under the first screen: her half, his half, one face, and what to do about it. "Half you." stands on one color, "Half
// them." on the other, and the button takes the reader's own half (docs/other-half.md).
import React from 'react';
import { useI18n, useUi } from '../../i18n';
import hero from '../../i18n/ui/hero';
import deckUi from '../../i18n/ui/deck';
import Halves from '../half/Halves';
import Lines from '../Lines';
import { ems } from '../../lib/ems';
import { PAIRS } from '../../lib/half/poster';
import { trackEvent } from '../../services/analytics';

/** Where a line may break: between words; in Japanese after a pause; in Chinese before the verb */
const breaks = (s: string, lang: string): string[] => (lang === 'ja' ? s.split(/(?<=[、，])/) : lang === 'zh' ? s.split(/(?=是)|\s+/) : s.split(/ +/)).filter(Boolean);

const TwoHalves: React.FC<{ onTake: () => void }> = ({ onTake }) => {
  const T = useUi(hero), K = useUi(deckUi), { lang } = useI18n(), lines = K.halfTitle.map(x => breaks(x, lang));
  const say = (l: string[]) => <span aria-hidden className="hero-half font-display text-slate-900">{l.map((x, i) => <span key={i} className="block whitespace-nowrap">{x}</span>)}</span>;
  const cta = <button type="button" onClick={onTake} className="deck-btn w-full lg:w-auto lg:px-9 bg-slate-900 text-white hover:bg-black" data-testid="take-half">{K.halfYes}</button>;
  return (
    <section id="half" data-testid="two-halves" className="hero-halves relative bg-white" style={{ ['--word' as any]: (Math.max(2, ...lines.flat().map(ems)) * 1.03).toFixed(2), ['--rows' as any]: Math.max(2, ...lines.map(l => l.length)), ['--rows-r' as any]: lines[1].length }}>
      <h2 className="sr-only">{K.halfTitle.join(' ')}</h2>
      <Halves hint pair={PAIRS[0]} people={['her', 'him']} sizes="(min-width: 1024px) min(62vw, 110vh), 125vw" className="hero-stage" onPlay={() => trackEvent('hero_seam')}
        left={<div className="hero-side hero-side-l">{say(lines[0])}</div>}
        right={<div className="hero-side hero-side-r">{say(lines[1])}</div>}>
        <div className="hero-act hidden lg:block"><p className="mb-5 text-[1.2rem] font-medium leading-[1.36] text-slate-900 [text-wrap:pretty]"><Lines text={T.asOne} /></p>{cta}</div>
      </Halves>
      <div className="lg:hidden px-5 pt-4 pb-5 max-w-[33rem] mx-auto"><p className="mb-3.5 text-center text-[16.5px] font-medium leading-[1.38] text-slate-900 [text-wrap:balance]"><Lines text={T.asOne} /></p>{cta}</div>
    </section>
  );
};
export default TwoHalves;
