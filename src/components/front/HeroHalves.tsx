// The first screen: her half, his half, one face; and the line that has two halves too. "Tinder finds love." stands on one
// color, "Belluh keeps it." on the other. The old front page opened on two faces and said nothing you could do; this one
// is two faces, and what to do is become one of them.
import React from 'react';
import { useI18n, useUi } from '../../i18n';
import hero from '../../i18n/ui/hero';
import deckUi from '../../i18n/ui/deck';
import Halves from '../half/Halves';
import Lines, { sentences } from '../Lines';
import { leadingApp } from '../MetOnApp';
import { ems } from '../../lib/ems';
import { PAIRS } from '../../lib/half/poster';
import { trackEvent } from '../../services/analytics';

/** Where a line may break: between words; in Japanese after a pause; in Chinese before the verb */
const breaks = (s: string, lang: string): string[] => (lang === 'ja' ? s.split(/(?<=[、，])/) : lang === 'zh' ? s.split(/(?=负责)|\s+/) : s.split(/ +/)).filter(Boolean);

const HeroHalves: React.FC<{ onTake: () => void; onLogin: () => void }> = ({ onTake, onLogin }) => {
  const T = useUi(hero), K = useUi(deckUi);
  const { d, f, country, lang } = useI18n(), app = leadingApp(country, lang), line = app ? f(T.brand, { app }) : T.generic, [one, two] = sentences(line), words = [breaks(one, lang), breaks(two ?? '', lang)];
  const widest = Math.max(2.6, ...words.flat().map(ems)) * 1.03, gap = lang === 'ja' || lang === 'zh' ? '' : ' ';
  // Three words or fewer each: one a line, so the two halves of the line stand level. Otherwise no line is wider than the
  // longest word, which is as wide as the space beside a face
  const stacked = words.every(w => w.length <= 3), lines = words.map(w => (stacked ? w : w.reduce<string[]>((out, x) => { const last = out[out.length - 1]; if (last !== undefined && ems(last + gap + x) <= widest) out[out.length - 1] = last + gap + x; else out.push(x); return out; }, [])));
  const say = (l: string[]) => <span aria-hidden className="hero-half font-display text-slate-900">{l.map((x, i) => <span key={i} className="block whitespace-nowrap">{x}</span>)}</span>;
  const cta = <button type="button" onClick={onTake} className="deck-btn w-full lg:w-auto lg:px-9 bg-slate-900 text-white hover:bg-black" data-testid="take-half">{K.halfYes}</button>;
  return (
    <section data-testid="hero" className="hero-halves relative bg-white" style={{ ['--word' as any]: widest.toFixed(2), ['--rows' as any]: Math.max(3, ...lines.map(l => l.length)), ['--rows-r' as any]: lines[1].length }}>
      <h1 className="sr-only">{line}</h1>
      <Halves now hint pair={PAIRS[0]} people={['her', 'him']} sizes="(min-width: 1024px) min(62vw, 110vh), 125vw" className="hero-stage" onPlay={() => trackEvent('hero_seam')}
        left={<div className="hero-side hero-side-l">{say(lines[0])}</div>}
        right={<div className="hero-side hero-side-r">{say(lines[1])}</div>}>
        <div className="hero-act hidden lg:block"><p className="mb-5 text-[1.2rem] font-medium leading-[1.36] text-slate-900 [text-wrap:pretty]"><Lines text={T.asOne} /></p>{cta}<button type="button" onClick={onLogin} className="mt-2 block h-11 text-[16px] font-semibold text-slate-900 hover:opacity-65">{d.common.haveAccount}</button></div>
      </Halves>
      <div className="lg:hidden px-5 pt-4 pb-5 max-w-[33rem] mx-auto"><p className="mb-3.5 text-center text-[16.5px] font-medium leading-[1.38] text-slate-900 [text-wrap:balance]"><Lines text={T.asOne} /></p>{cta}</div>
    </section>
  );
};
export default HeroHalves;
