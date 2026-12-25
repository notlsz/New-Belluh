// Pick your color. A box of every pastel there is: you're the top of the macaron, they're the bottom, and the part of the page it's on
// turns whatever color is picked. Both stay in this browser, and go along when somebody starts (src/lib/colors.ts, docs/colors.md).
import React, { useEffect, useRef, useState } from 'react';
import Title, { Lead } from './Title';
import ColorBox, { useColorName } from '../ColorBox';
import { Macaron } from '../Macaron';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/colors';
import { colorOf, keepColor, keepTheirs, keptColor, keptTheirs } from '../../lib/colors';
import { splash, type At } from '../../lib/wear';
import { useTwo } from '../../lib/two';
import { trackEvent } from '../../services/analytics';

/** What the page arrives in: the two halves of Belluh's own dragonfly */
const FIRST = ['blueberry', 'strawberry'] as const;

const Colors: React.FC<{ onStart: () => void }> = ({ onStart }) => {
  const T = useUi(words), { f } = useI18n(), nameOf = useColorName(), two = useTwo();
  const [worn, setWorn] = useState<[string, string]>([...FIRST]), [half, setHalf] = useState<0 | 1>(0), [jump, setJump] = useState<{ half: 0 | 1; n: number } | undefined>();
  const picked = useRef<[boolean, boolean]>([false, false]), later = useRef(0), counted = useRef(false);
  useEffect(() => {
    const a = keptColor(), b = keptTheirs(); if (!colorOf(a) && !colorOf(b)) return;
    picked.current = [!!colorOf(a), !!colorOf(b)]; setWorn([colorOf(a) ? a! : FIRST[0], colorOf(b) ? b! : FIRST[1]]);
  }, []);
  useEffect(() => () => window.clearTimeout(later.current), []);
  // Its pictures wait until the page is nearly there, and stay once they've come
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!box.current || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { e.target.classList.add('mac-seen'); io.disconnect(); } }, { rootMargin: '500px 0px' }); io.observe(box.current); return () => io.disconnect();
  }, []);
  const pick = (key: string, at: At | null) => {
    const h = half, first = !picked.current[1] && h === 0; window.clearTimeout(later.current);
    splash(at, () => { setWorn(w => (h ? [w[0], key] : [key, w[1]])); if (at) setJump(j => ({ half: h, n: (j?.n ?? 0) + 1 })); });
    picked.current = h ? [picked.current[0], true] : [true, picked.current[1]]; (h ? keepTheirs : keepColor)(key);
    try { navigator.vibrate?.(8); } catch { /* no motor */ }
    if (!counted.current) { counted.current = true; trackEvent('color_picked', { front: true }); }
    // Yours is chosen: now theirs. Not while somebody is still sliding or trying one after another.
    if (first) later.current = window.setTimeout(() => setHalf(1), 1900);
  };
  const [a, b] = worn, on = colorOf(worn[half])!, both = picked.current[0] && picked.current[1];
  const say = both ? T.two : picked.current[0] || half ? `${f(T.you, { color: nameOf(a) })} ${two ? f(T.theirs, { name: two.them }) : T.theirsNoName}` : T.sub;
  const name = (h: 0 | 1) => <button key={h} type="button" onClick={() => { window.clearTimeout(later.current); splash(null, () => setHalf(h)); }} aria-pressed={half === h} data-half={h} className={`color-name ${half === h ? 'is-on' : ''}`} style={{ ['--under' as any]: colorOf(worn[h])!.deep }}>{nameOf(worn[h])}</button>;
  return (
    <section ref={box} id="colors" data-testid="colors" className="page-x py-20 md:py-28 scroll-mt-0 overflow-hidden transition-[background-color] duration-500" style={{ background: on.bg }}>
      <div className="grid gap-x-16 xl:gap-x-24 lg:grid-cols-2 lg:items-center">
        <div className="min-w-0">
          <Title>{T.title}</Title>
          <Lead className="mt-5 md:mt-6 max-w-xl text-slate-800">{T.front}</Lead>
          <div className="mt-8 lg:mt-12 mx-auto lg:mx-0 w-[min(82vw,24rem)] lg:w-[min(100%,29rem)]"><button type="button" onClick={() => setHalf(h => (h ? 0 : 1))} aria-label={T.title} tabIndex={-1} className="block w-full py-3 mac-hold"><Macaron top={colorOf(a)} bottom={colorOf(b)} jump={jump} /></button></div>
          <p className="mt-5 text-center lg:text-left font-display text-slate-900 text-[1.9rem] sm:text-[2.3rem] lg:text-[2.7rem] leading-[1.18]" data-testid="pair">{T.pair.split(/(\{[ab]\})/).map((x, i) => (x === '{a}' ? name(0) : x === '{b}' ? name(1) : <span key={`s${i}`}>{x}</span>))}</p>
          <p className="mt-2 min-h-[1.6rem] text-center lg:text-left text-[16.5px] font-semibold leading-snug" style={{ color: on.ink }} aria-live="polite">{say}</p>
        </div>
        <div className="min-w-0 mt-8 lg:mt-0">
          <ColorBox value={worn[half]} onPick={pick} />
          <button type="button" onClick={onStart} className="deck-btn w-full mt-7 bg-slate-900 text-white hover:bg-black" data-testid="color-start">{T.start}</button>
        </div>
      </div>
    </section>
  );
};
export default Colors;
